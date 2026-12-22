import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';

export const KNOWLEDGE_INGESTION_QUEUE_PORT = 'KNOWLEDGE_INGESTION_QUEUE_PORT';

export interface KnowledgeIngestionJobPayload {
  readonly operationId: string;
  readonly documentId: string;
  readonly audience: KnowledgeAudience;
  readonly mimeType: string;
  readonly targetBuildId: string;
  readonly supersededBuildId: string | null;
  readonly supersededSourceKey: string | null;
}

export interface IKnowledgeIngestionQueuePort {
  enqueueProcessDocument(payload: KnowledgeIngestionJobPayload): Promise<void>;
  enqueueDeleteDocument(payload: KnowledgeIngestionJobPayload): Promise<void>;
}
