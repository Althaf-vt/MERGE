import { Inject, Injectable } from '@nestjs/common';
import {
  KNOWLEDGE_CHAT_DEFAULT_THREAD_LIST_LIMIT,
  KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL,
  KNOWLEDGE_CHAT_MIN_THREAD_LIST_LIMIT,
} from '../../domain/constants/knowledge-chat-thread.constant';
import {
  IKnowledgeChatThreadRepository,
  KNOWLEDGE_CHAT_THREAD_REPOSITORY,
} from '../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { KnowledgeChatThreadSummaryDto } from '../dtos/knowledge-chat-thread.dto';
import { IKnowledgeScopeHasherPort, KNOWLEDGE_SCOPE_HASHER_PORT } from '../interfaces/knowledge-scope-hasher.interface';
import {
  IListKnowledgeChatThreadsUseCase,
  ListKnowledgeChatThreadsCommand,
} from '../interfaces/list-knowledge-chat-threads.use-case.interface';
import { KnowledgeChatThreadMapper } from '../mappers/knowledge-chat-thread.mapper';

@Injectable()
export class ListKnowledgeChatThreadsUseCase implements IListKnowledgeChatThreadsUseCase {
  constructor(
    @Inject(KNOWLEDGE_CHAT_THREAD_REPOSITORY)
    private readonly _threadRepository: IKnowledgeChatThreadRepository,
    @Inject(KNOWLEDGE_SCOPE_HASHER_PORT)
    private readonly _scopeHasher: IKnowledgeScopeHasherPort,
  ) {}

  async execute(command: ListKnowledgeChatThreadsCommand): Promise<readonly KnowledgeChatThreadSummaryDto[]> {
    const scopeHash = this._scopeHasher.hashScope(command);
    const requestedLimit = command.limit ?? KNOWLEDGE_CHAT_DEFAULT_THREAD_LIST_LIMIT;
    const limit = Math.max(
      KNOWLEDGE_CHAT_MIN_THREAD_LIST_LIMIT,
      Math.min(KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL, requestedLimit),
    );

    const threads = await this._threadRepository.listByPrincipal(
      command.principalType,
      command.principalId,
      scopeHash,
      limit,
    );

    return KnowledgeChatThreadMapper.toSummaryDtoList(threads);
  }
}
