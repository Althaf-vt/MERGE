import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  IKnowledgeVectorStorePort,
  KnowledgeVectorChunkRecord,
  KnowledgeVectorSearchFilter,
} from '../../application/interfaces/knowledge-vector-store.interface';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../constants/knowledge-chunk-persistence.constant';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';
import { AtlasProjectedChunkRow } from '../persistence/interfaces/atlas-projected-chunk-row.interface';

@Injectable()
export class AtlasKnowledgeVectorStoreAdapter implements IKnowledgeVectorStorePort {
  constructor(@InjectConnection() private readonly _connection: Connection) {}

  buildVectorSearchPipeline(
    queryVector: readonly number[],
    filter: KnowledgeVectorSearchFilter,
  ): Record<string, unknown>[] {
    const config = loadKnowledgeChatConfig();
    const indexName = filter.audience === 'admin' ? config.adminChunksCollection : config.memberChunksCollection;

    return [
      {
        [KNOWLEDGE_LANGCHAIN_CONSTANTS.VECTOR_SEARCH_STAGE]: {
          index: indexName,
          path: KNOWLEDGE_CHUNK_BSON_FIELDS.VECTOR,
          queryVector: [...queryVector],
          numCandidates: filter.limit * KNOWLEDGE_LANGCHAIN_CONSTANTS.NUM_CANDIDATES_MULTIPLIER,
          limit: filter.limit,
          filter: {
            [KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE]: filter.audience,
            [KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP]: {
              [KNOWLEDGE_LANGCHAIN_CONSTANTS.MONGO_OP_IN]: [...filter.allowedAccessGroups],
            },
            [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: {
              [KNOWLEDGE_LANGCHAIN_CONSTANTS.MONGO_OP_IN]: [...filter.activeBuildIds],
            },
            [KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID]: filter.profileId,
          },
        },
      },
      {
        [KNOWLEDGE_LANGCHAIN_CONSTANTS.PROJECT_STAGE]: {
          _id: 0,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CHUNK_ID]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.REVISION]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.TEXT]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_TITLE]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_SECTION]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_PAGE]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_FROM]: 1,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_UNTIL]: 1,
          score: { $meta: KNOWLEDGE_LANGCHAIN_CONSTANTS.VECTOR_SEARCH_SCORE_META },
        },
      },
    ];
  }

  async upsertChunks(audience: KnowledgeAudience, chunks: readonly KnowledgeVectorChunkRecord[]): Promise<void> {
    if (chunks.length === 0) return;
    const collection = this._getCollection(audience);

    try {
      const operations = chunks.map((chunk) => ({
        updateOne: {
          filter: { [KNOWLEDGE_CHUNK_BSON_FIELDS.CHUNK_ID]: chunk.chunkId },
          update: {
            $set: {
              [KNOWLEDGE_CHUNK_BSON_FIELDS.CHUNK_ID]: chunk.chunkId,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID]: chunk.documentId,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.REVISION]: chunk.revision,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: chunk.buildId,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.ORDINAL]: chunk.ordinal,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.TEXT]: chunk.text,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.VECTOR]: [...chunk.vector],
              [KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID]: chunk.profileId,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE]: chunk.audience,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP]: chunk.accessGroup,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_FROM]: chunk.effectiveFrom,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_UNTIL]: chunk.effectiveUntil,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_TITLE]: chunk.citationTitle,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_SECTION]: chunk.citationSection,
              [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_PAGE]: chunk.citationPage,
            },
          },
          upsert: true,
        },
      }));
      await collection.bulkWrite(operations, { ordered: false });
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async searchChunks(
    queryVector: readonly number[],
    filter: KnowledgeVectorSearchFilter,
    signal?: AbortSignal,
  ): Promise<readonly RetrievedKnowledgePassage[]> {
    if (signal?.aborted) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_LANGCHAIN_ERRORS.REQUEST_ABORTED);
    }
    if (filter.allowedAccessGroups.length === 0 || filter.activeBuildIds.length === 0 || filter.limit <= 0) {
      return [];
    }

    const collection = this._getCollection(filter.audience);
    const pipeline = this.buildVectorSearchPipeline(queryVector, filter);

    try {
      const rows = await collection.aggregate<AtlasProjectedChunkRow>(pipeline).toArray();
      return rows.map((row) => ({
        chunkId: row.chunk_id,
        documentId: row.document_id,
        revision: row.revision,
        buildId: row.build_id,
        profileId: row.profile_id,
        audience: row.audience,
        accessGroup: row.access_group,
        text: row.text,
        score: row.score,
        title: row.citation_title,
        section: row.citation_section ?? null,
        page: row.citation_page ?? null,
        effectiveFrom: row.effective_from ? new Date(row.effective_from).toISOString() : null,
        effectiveUntil: row.effective_until ? new Date(row.effective_until).toISOString() : null,
      }));
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async deleteChunksByBuild(audience: KnowledgeAudience, documentId: string, buildId: string): Promise<void> {
    const collection = this._getCollection(audience);
    try {
      await collection.deleteMany({
        [KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID]: documentId,
        [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: buildId,
      });
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async countChunksByBuild(audience: KnowledgeAudience, documentId: string, buildId: string): Promise<number> {
    const collection = this._getCollection(audience);
    try {
      return await collection.countDocuments({
        [KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID]: documentId,
        [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: buildId,
      });
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  private _getCollection(audience: KnowledgeAudience) {
    const config = loadKnowledgeChatConfig();
    const collectionName = audience === 'admin' ? config.adminChunksCollection : config.memberChunksCollection;
    return this._connection.collection(collectionName);
  }
}
