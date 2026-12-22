import { Injectable } from '@nestjs/common';
import { QdrantClient } from '@qdrant/js-client-rest';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { KNOWLEDGE_CHAT_CONFIG_DEFAULTS } from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import {
  IKnowledgeVectorStorePort,
  KnowledgeVectorChunkRecord,
  KnowledgeVectorSearchFilter,
} from '../../application/interfaces/knowledge-vector-store.interface';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../constants/knowledge-chunk-persistence.constant';
import { toDeterministicPointUuid } from '../persistence/knowledge-chunk-id.helper';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';
import { buildSparseTextVector } from './qdrant-sparse-vector.helper';

@Injectable()
export class QdrantKnowledgeVectorStoreAdapter implements IKnowledgeVectorStorePort {
  private _client: QdrantClient | null = null;

  buildHybridQueryRequest(queryVector: readonly number[], filter: KnowledgeVectorSearchFilter) {
    const config = loadKnowledgeChatConfig();
    const candidateLimit = Math.max(filter.limit, config.retrievalCandidateLimit);
    const payloadFilter = {
      must: [
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE, match: { value: filter.audience } },
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP, match: { any: [...filter.allowedAccessGroups] } },
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID, match: { any: [...filter.activeBuildIds] } },
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID, match: { value: filter.profileId } },
      ],
    };

    const prefetch: Array<Record<string, unknown>> = [
      {
        query: [...queryVector],
        using: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_DENSE_VECTOR_NAME,
        filter: payloadFilter,
        limit: candidateLimit,
      },
    ];

    if (filter.queryText && filter.queryText.trim().length > 0) {
      const sparse = buildSparseTextVector(filter.queryText);
      if (sparse.indices.length > 0) {
        prefetch.push({
          query: sparse,
          using: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_SPARSE_VECTOR_NAME,
          filter: payloadFilter,
          limit: candidateLimit,
        });
      }
    }

    return {
      prefetch,
      query: { fusion: KNOWLEDGE_LANGCHAIN_CONSTANTS.QDRANT_FUSION_RRF },
      with_payload: true,
      limit: candidateLimit,
    };
  }

  async upsertChunks(audience: KnowledgeAudience, chunks: readonly KnowledgeVectorChunkRecord[]): Promise<void> {
    if (chunks.length === 0) return;
    const client = this._getClient();
    const collectionName = this._getCollectionName(audience);

    try {
      const points = chunks.map((chunk) => ({
        id: toDeterministicPointUuid(chunk.chunkId),
        vector: {
          [KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_DENSE_VECTOR_NAME]: [...chunk.vector],
          [KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_SPARSE_VECTOR_NAME]: buildSparseTextVector(chunk.text),
        },
        payload: {
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CHUNK_ID]: chunk.chunkId,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID]: chunk.documentId,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.REVISION]: chunk.revision,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: chunk.buildId,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.ORDINAL]: chunk.ordinal,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.TEXT]: chunk.text,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID]: chunk.profileId,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE]: chunk.audience,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP]: chunk.accessGroup,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_FROM]: chunk.effectiveFrom?.toISOString() ?? null,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_UNTIL]: chunk.effectiveUntil?.toISOString() ?? null,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_TITLE]: chunk.citationTitle,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_SECTION]: chunk.citationSection,
          [KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_PAGE]: chunk.citationPage,
        },
      }));
      await client.upsert(collectionName, { wait: true, points });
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

    const client = this._getClient();
    const collectionName = this._getCollectionName(filter.audience);
    const request = this.buildHybridQueryRequest(queryVector, filter);

    try {
      const result = await client.query(collectionName, request);
      return result.points.map((point) => {
        const p = point.payload ?? {};
        const section = p[KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_SECTION];
        const page = p[KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_PAGE];
        const effectiveFrom = p[KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_FROM];
        const effectiveUntil = p[KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_UNTIL];
        return {
          chunkId: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.CHUNK_ID),
          documentId: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID),
          revision: Number(p[KNOWLEDGE_CHUNK_BSON_FIELDS.REVISION] ?? 0),
          buildId: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID),
          profileId: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID),
          audience: (p[KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE] as KnowledgeAudience) ?? filter.audience,
          accessGroup: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP),
          text: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.TEXT),
          score: point.score,
          title: this._readString(p, KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_TITLE),
          section: typeof section === 'string' ? section : null,
          page: typeof page === 'number' ? page : null,
          effectiveFrom: typeof effectiveFrom === 'string' ? effectiveFrom : null,
          effectiveUntil: typeof effectiveUntil === 'string' ? effectiveUntil : null,
        };
      });
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async deleteChunksByBuild(audience: KnowledgeAudience, documentId: string, buildId: string): Promise<void> {
    const client = this._getClient();
    const collectionName = this._getCollectionName(audience);
    try {
      await client.delete(collectionName, {
        wait: true,
        filter: {
          must: [
            { key: KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID, match: { value: documentId } },
            { key: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID, match: { value: buildId } },
          ],
        },
      });
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async countChunksByBuild(audience: KnowledgeAudience, documentId: string, buildId: string): Promise<number> {
    const client = this._getClient();
    const collectionName = this._getCollectionName(audience);
    try {
      const response = await client.count(collectionName, {
        filter: {
          must: [
            { key: KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID, match: { value: documentId } },
            { key: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID, match: { value: buildId } },
          ],
        },
        exact: true,
      });
      return response.count;
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_LANGCHAIN_ERRORS.VECTOR_SEARCH_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  private _getClient(): QdrantClient {
    const config = loadKnowledgeChatConfig();
    if (!config.qdrantUrl) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_LANGCHAIN_ERRORS.QDRANT_NOT_CONFIGURED);
    }
    if (!this._client) {
      this._client = new QdrantClient({
        url: config.qdrantUrl,
        ...(config.qdrantApiKey ? { apiKey: config.qdrantApiKey } : {}),
      });
    }
    return this._client;
  }

  private _getCollectionName(audience: KnowledgeAudience): string {
    const config = loadKnowledgeChatConfig();
    return audience === 'admin' ? config.adminChunksCollection : config.memberChunksCollection;
  }

  private _readString(payload: Record<string, unknown>, key: string): string {
    const value = payload[key];
    return typeof value === 'string' ? value : '';
  }
}
