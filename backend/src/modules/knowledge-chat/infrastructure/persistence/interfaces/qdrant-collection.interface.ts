import { KNOWLEDGE_CHAT_CONFIG_DEFAULTS } from '../../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import { KnowledgeAudience } from '../../../domain/interfaces/knowledge-catalog.types';

export interface QdrantPayloadIndexDefinition {
  readonly fieldName: string;
  readonly fieldSchema: typeof KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_PAYLOAD_TYPE_KEYWORD;
}

export interface QdrantCollectionDefinition {
  readonly audience: KnowledgeAudience;
  readonly collectionName: string;
  readonly vectors: {
    readonly [KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_DENSE_VECTOR_NAME]: {
      readonly size: number;
      readonly distance: typeof KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_DISTANCE;
    };
  };
  readonly sparseVectors: {
    readonly [KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_SPARSE_VECTOR_NAME]: {
      readonly modifier: typeof KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_SPARSE_MODIFIER;
    };
  };
  readonly payloadIndexes: readonly QdrantPayloadIndexDefinition[];
}

export interface QdrantAudienceCollectionPair {
  readonly member: QdrantCollectionDefinition;
  readonly admin: QdrantCollectionDefinition;
}
