import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatOpenAI } from '@langchain/openai';
import { Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { KNOWLEDGE_CHAT_INTEGRATION_MODES } from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import {
  IKnowledgeGenerationPort,
  KnowledgeGenerationPromptInput,
  KnowledgeGenerationResult,
} from '../../application/interfaces/knowledge-generation.interface';
import { KnowledgeGenerationConfig } from '../config/interfaces/knowledge-chat-config.interface';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';
import { runWithBoundedRetry } from './knowledge-provider-retry.helper';

@Injectable()
export class LangchainGenerationAdapter implements IKnowledgeGenerationPort {
  async generateAnswer(input: KnowledgeGenerationPromptInput): Promise<KnowledgeGenerationResult> {
    const generation = this._requireValidConfig();
    const client = this._createChatClient(generation, input.maxOutputTokens);

    const response = await runWithBoundedRetry(
      (signal) =>
        client.invoke([new SystemMessage(input.systemPrompt), new HumanMessage(input.userPrompt)], { signal }),
      generation.timeoutMs,
      KNOWLEDGE_LANGCHAIN_ERRORS.GENERATION_PROVIDER_FAILED,
      input.signal,
    );

    const rawText = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    const finishReason =
      typeof response.response_metadata?.finish_reason === 'string' ? response.response_metadata.finish_reason : null;

    return {
      rawText,
      model: generation.model,
      finishReason,
    };
  }

  private _requireValidConfig(): KnowledgeGenerationConfig {
    const { generation } = loadKnowledgeChatConfig();
    if (!generation.isValid) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_LANGCHAIN_ERRORS.INVALID_GENERATION_CONFIG);
    }
    return generation;
  }

  private _createChatClient(config: KnowledgeGenerationConfig, maxTokens: number): ChatOpenAI | ChatGoogleGenerativeAI {
    if (config.integrationMode === KNOWLEDGE_CHAT_INTEGRATION_MODES.NATIVE) {
      return new ChatGoogleGenerativeAI({
        apiKey: config.apiKey,
        model: config.model,
        temperature: KNOWLEDGE_LANGCHAIN_CONSTANTS.GENERATION_TEMPERATURE,
        maxOutputTokens: maxTokens,
      });
    }

    return new ChatOpenAI({
      apiKey: config.apiKey,
      model: config.model,
      temperature: KNOWLEDGE_LANGCHAIN_CONSTANTS.GENERATION_TEMPERATURE,
      maxTokens,
      configuration: { baseURL: config.endpoint },
    });
  }
}
