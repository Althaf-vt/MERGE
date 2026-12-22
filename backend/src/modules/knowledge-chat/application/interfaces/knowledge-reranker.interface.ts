import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';

export const KNOWLEDGE_RERANKER_PORT = 'KNOWLEDGE_RERANKER_PORT';

export interface IKnowledgeRerankerPort {
  rerank(
    query: string,
    passages: readonly RetrievedKnowledgePassage[],
    topK: number,
    signal?: AbortSignal,
  ): Promise<readonly RetrievedKnowledgePassage[]>;
}
