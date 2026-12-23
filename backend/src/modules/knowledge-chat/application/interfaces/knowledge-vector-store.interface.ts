import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';

export const KNOWLEDGE_VECTOR_STORE_PORT = 'KNOWLEDGE_VECTOR_STORE_PORT';

export interface KnowledgeVectorChunkRecord {
  readonly chunkId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly buildId: string;
  readonly ordinal: number;
  readonly text: string;
  readonly vector: readonly number[];
  readonly profileId: string;
  readonly audience: KnowledgeAudience;
  readonly accessGroup: string;
  readonly effectiveFrom: Date | null;
  readonly effectiveUntil: Date | null;
  readonly citationTitle: string;
  readonly citationSection: string | null;
  readonly citationPage: number | null;
}

export interface KnowledgeVectorSearchFilter {
  readonly audience: KnowledgeAudience;
  readonly allowedAccessGroups: readonly string[];
  readonly activeBuildIds: readonly string[];
  readonly profileId: string;
  readonly limit: number;
  readonly queryText?: string;
}

export interface IKnowledgeVectorStorePort {
  upsertChunks(audience: KnowledgeAudience, chunks: readonly KnowledgeVectorChunkRecord[]): Promise<void>;
  searchChunks(
    queryVector: readonly number[],
    filter: KnowledgeVectorSearchFilter,
    signal?: AbortSignal,
  ): Promise<readonly RetrievedKnowledgePassage[]>;
  deleteChunksByBuild(audience: KnowledgeAudience, documentId: string, buildId: string): Promise<void>;
  countChunksByBuild(audience: KnowledgeAudience, documentId: string, buildId: string): Promise<number>;
}
