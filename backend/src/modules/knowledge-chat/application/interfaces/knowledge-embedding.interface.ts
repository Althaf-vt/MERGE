import { EmbeddingProfile } from '../../domain/interfaces/embedding-profile.types';

export const KNOWLEDGE_EMBEDDING_PORT = 'KNOWLEDGE_EMBEDDING_PORT';

export interface IKnowledgeEmbeddingPort {
  getActiveProfile(): EmbeddingProfile;
  embedDocuments(texts: readonly string[], signal?: AbortSignal): Promise<readonly number[][]>;
  embedQuery(text: string, signal?: AbortSignal): Promise<number[]>;
}
