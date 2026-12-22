import { Injectable } from '@nestjs/common';
import { IKnowledgeRerankerPort } from '../../application/interfaces/knowledge-reranker.interface';
import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';
import { JinaRerankResponse } from './interfaces/jina-rerank-response.interface';
import { runWithBoundedRetry } from './knowledge-provider-retry.helper';

@Injectable()
export class KnowledgeRerankerAdapter implements IKnowledgeRerankerPort {
  async rerank(
    query: string,
    passages: readonly RetrievedKnowledgePassage[],
    topK: number,
    signal?: AbortSignal,
  ): Promise<readonly RetrievedKnowledgePassage[]> {
    if (topK <= 0 || passages.length === 0) return [];
    const { reranker } = loadKnowledgeChatConfig();
    if (!reranker.isValid || passages.length <= 1) {
      return passages.slice(0, topK);
    }

    const payload = await runWithBoundedRetry(
      async (attemptSignal) => {
        const response = await fetch(reranker.endpoint, {
          method: KNOWLEDGE_LANGCHAIN_CONSTANTS.RERANKER_HTTP_METHOD,
          headers: {
            Authorization: `${KNOWLEDGE_LANGCHAIN_CONSTANTS.RERANKER_AUTH_PREFIX}${reranker.apiKey}`,
            'Content-Type': KNOWLEDGE_LANGCHAIN_CONSTANTS.RERANKER_CONTENT_TYPE,
          },
          body: JSON.stringify({
            model: reranker.model,
            query,
            top_n: Math.min(topK, passages.length),
            documents: passages.map((passage) => passage.text),
          }),
          signal: attemptSignal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return (await response.json()) as JinaRerankResponse;
      },
      reranker.timeoutMs,
      KNOWLEDGE_LANGCHAIN_ERRORS.RERANKER_PROVIDER_FAILED,
      signal,
    );

    const reranked: RetrievedKnowledgePassage[] = [];
    for (const item of payload.results) {
      const passage = passages[item.index];
      if (passage) {
        reranked.push({ ...passage, score: item.relevance_score });
      }
    }
    return reranked.length > 0 ? reranked.slice(0, topK) : passages.slice(0, topK);
  }
}
