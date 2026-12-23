import { Inject, Injectable } from '@nestjs/common';
import {
  KNOWLEDGE_CHAT_DEFAULT_THREAD_LIST_LIMIT,
  KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL,
} from '../../domain/constants/knowledge-chat-thread.constant';
import {
  IKnowledgeChatThreadRepository,
  KNOWLEDGE_CHAT_THREAD_REPOSITORY,
} from '../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { KnowledgeChatThreadSummaryDto } from '../dtos/knowledge-chat-thread.dto';
import {
  IListKnowledgeChatThreadsUseCase,
  ListKnowledgeChatThreadsCommand,
} from '../interfaces/list-knowledge-chat-threads.use-case.interface';
import { KnowledgeChatThreadMapper } from '../mappers/knowledge-chat-thread.mapper';
import { computeKnowledgeScopeHash } from './knowledge-chat-scope.helper';

@Injectable()
export class ListKnowledgeChatThreadsUseCase implements IListKnowledgeChatThreadsUseCase {
  constructor(
    @Inject(KNOWLEDGE_CHAT_THREAD_REPOSITORY)
    private readonly _threadRepository: IKnowledgeChatThreadRepository,
  ) {}

  async execute(command: ListKnowledgeChatThreadsCommand): Promise<readonly KnowledgeChatThreadSummaryDto[]> {
    const scopeHash = computeKnowledgeScopeHash(command);
    const requestedLimit = command.limit ?? KNOWLEDGE_CHAT_DEFAULT_THREAD_LIST_LIMIT;
    const limit = Math.max(1, Math.min(KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL, requestedLimit));

    const threads = await this._threadRepository.listByPrincipal(
      command.principalType,
      command.principalId,
      scopeHash,
      limit,
    );

    return KnowledgeChatThreadMapper.toSummaryDtoList(threads);
  }
}
