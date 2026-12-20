import {
  KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS,
  KNOWLEDGE_CHAT_INFRA_ERRORS,
} from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { KnowledgeChatConfig } from '../config/knowledge-chat.config';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../constants/knowledge-chunk-persistence.constant';

export interface AtlasVectorFieldDefinition {
  readonly type: 'vector';
  readonly path: string;
  readonly numDimensions: number;
  readonly similarity: 'cosine';
}

export interface AtlasFilterFieldDefinition {
  readonly type: 'filter';
  readonly path: string;
}

export interface KnowledgeVectorIndexDefinition {
  readonly audience: KnowledgeAudience;
  readonly collectionName: string;
  readonly indexName: string;
  readonly type: 'vectorSearch';
  readonly definition: {
    readonly fields: readonly (AtlasVectorFieldDefinition | AtlasFilterFieldDefinition)[];
  };
}

export interface AudienceVectorIndexPair {
  readonly member: KnowledgeVectorIndexDefinition;
  readonly admin: KnowledgeVectorIndexDefinition;
}

function buildSingleAudienceIndex(
  audience: KnowledgeAudience,
  collectionName: string,
  indexName: string,
  numDimensions: number,
): KnowledgeVectorIndexDefinition {
  if (!KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS.includes(numDimensions)) {
    throw new Error(`${KNOWLEDGE_CHAT_INFRA_ERRORS.UNSUPPORTED_EMBEDDING_DIMENSION} ${numDimensions}`);
  }

  return {
    audience,
    collectionName,
    indexName,
    type: 'vectorSearch',
    definition: {
      fields: [
        {
          type: 'vector',
          path: KNOWLEDGE_CHUNK_BSON_FIELDS.VECTOR,
          numDimensions,
          similarity: 'cosine',
        },
        { type: 'filter', path: KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE },
        { type: 'filter', path: KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP },
        { type: 'filter', path: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID },
        { type: 'filter', path: KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID },
      ],
    },
  };
}

export function buildKnowledgeVectorIndexDefinitions(config: KnowledgeChatConfig): AudienceVectorIndexPair {
  const numDimensions = config.embedding.dimension;
  return {
    member: buildSingleAudienceIndex(
      'member',
      config.memberChunksCollection,
      config.memberVectorIndexName,
      numDimensions,
    ),
    admin: buildSingleAudienceIndex('admin', config.adminChunksCollection, config.adminVectorIndexName, numDimensions),
  };
}
