import { TaskType } from '@google/generative-ai';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { OpenAIEmbeddings } from '@langchain/openai';
import { Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { KNOWLEDGE_CHAT_INTEGRATION_MODES } from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import { IKnowledgeEmbeddingPort } from '../../application/interfaces/knowledge-embedding.interface';
import { EmbeddingProfile } from '../../domain/interfaces/embedding-profile.types';
import { KnowledgeEmbeddingConfig } from '../config/interfaces/knowledge-chat-config.interface';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';
import { runWithBoundedRetry } from './knowledge-provider-retry.helper';

@Injectable()
export class LangchainEmbeddingAdapter implements IKnowledgeEmbeddingPort {
  getActiveProfile(): EmbeddingProfile {
    const { embedding } = loadKnowledgeChatConfig();
    return {
      profileId: `${embedding.provider}-${embedding.model}-d${embedding.dimension}`,
      provider: embedding.provider,
      modelRevision: embedding.model,
      dimension: embedding.dimension,
      documentTaskType: embedding.documentTaskType,
      queryTaskType: embedding.queryTaskType,
      preprocessing: KNOWLEDGE_LANGCHAIN_CONSTANTS.EMBEDDING_PREPROCESSING_VERSION,
      normalizeVector: embedding.normalizeVector,
    };
  }

  async embedDocuments(texts: readonly string[], signal?: AbortSignal): Promise<readonly number[][]> {
    if (texts.length === 0) return [];
    const embedding = this._requireValidConfig();

    const vectors = await runWithBoundedRetry(
      () => this._createEmbeddingsClient(embedding, TaskType.RETRIEVAL_DOCUMENT).embedDocuments([...texts]),
      embedding.timeoutMs,
      KNOWLEDGE_LANGCHAIN_ERRORS.EMBEDDING_PROVIDER_FAILED,
      signal,
    );

    for (const vector of vectors) {
      this._assertDimension(vector, embedding.dimension);
    }
    return vectors;
  }

  async embedQuery(text: string, signal?: AbortSignal): Promise<number[]> {
    const embedding = this._requireValidConfig();

    const vector = await runWithBoundedRetry(
      () => this._createEmbeddingsClient(embedding, TaskType.RETRIEVAL_QUERY).embedQuery(text),
      embedding.timeoutMs,
      KNOWLEDGE_LANGCHAIN_ERRORS.EMBEDDING_PROVIDER_FAILED,
      signal,
    );

    this._assertDimension(vector, embedding.dimension);
    return vector;
  }

  private _requireValidConfig(): KnowledgeEmbeddingConfig {
    const { embedding } = loadKnowledgeChatConfig();
    if (!embedding.isValid) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_LANGCHAIN_ERRORS.INVALID_EMBEDDING_CONFIG);
    }
    return embedding;
  }

  private _createEmbeddingsClient(
    config: KnowledgeEmbeddingConfig,
    taskType: TaskType,
  ): GoogleGenerativeAIEmbeddings | OpenAIEmbeddings {
    if (config.integrationMode === KNOWLEDGE_CHAT_INTEGRATION_MODES.OPENAI_COMPATIBLE) {
      return new OpenAIEmbeddings({
        apiKey: config.apiKey,
        model: config.model,
        dimensions: config.dimension,
        configuration: { baseURL: config.endpoint },
      });
    }

    return new GoogleGenerativeAIEmbeddings({
      apiKey: config.apiKey,
      model: config.model,
      taskType,
    });
  }

  private _assertDimension(vector: readonly number[], expectedDimension: number): void {
    if (vector.length !== expectedDimension) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_LANGCHAIN_ERRORS.EMBEDDING_DIMENSION_MISMATCH);
    }
  }
}
