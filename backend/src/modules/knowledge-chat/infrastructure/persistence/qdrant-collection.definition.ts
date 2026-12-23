import {
  KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS,
  KNOWLEDGE_CHAT_CONFIG_DEFAULTS,
  KNOWLEDGE_CHAT_INFRA_ERRORS,
} from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { KnowledgeChatConfig } from '../config/interfaces/knowledge-chat-config.interface';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../constants/knowledge-chunk-persistence.constant';
import { QdrantAudienceCollectionPair, QdrantCollectionDefinition } from './interfaces/qdrant-collection.interface';

function buildSingleQdrantCollection(
  audience: KnowledgeAudience,
  collectionName: string,
  dimension: number,
): QdrantCollectionDefinition {
  if (!KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS.includes(dimension)) {
    throw new Error(`${KNOWLEDGE_CHAT_INFRA_ERRORS.UNSUPPORTED_EMBEDDING_DIMENSION} ${dimension}`);
  }

  return {
    audience,
    collectionName,
    vectors: {
      [KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_DENSE_VECTOR_NAME]: {
        size: dimension,
        distance: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_DISTANCE,
      },
    },
    sparseVectors: {
      [KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_SPARSE_VECTOR_NAME]: {
        modifier: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_SPARSE_MODIFIER,
      },
    },
    payloadIndexes: [
      {
        fieldName: KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE,
        fieldSchema: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_PAYLOAD_TYPE_KEYWORD,
      },
      {
        fieldName: KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP,
        fieldSchema: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_PAYLOAD_TYPE_KEYWORD,
      },
      {
        fieldName: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID,
        fieldSchema: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_PAYLOAD_TYPE_KEYWORD,
      },
      {
        fieldName: KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID,
        fieldSchema: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_PAYLOAD_TYPE_KEYWORD,
      },
    ],
  };
}

export function buildQdrantCollectionDefinitions(config: KnowledgeChatConfig): QdrantAudienceCollectionPair {
  const dimension = config.embedding.dimension;
  return {
    member: buildSingleQdrantCollection('member', config.memberChunksCollection, dimension),
    admin: buildSingleQdrantCollection('admin', config.adminChunksCollection, dimension),
  };
}
