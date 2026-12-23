import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { KNOWLEDGE_CHAT_THREAD_ERRORS } from '../../domain/constants/knowledge-chat-thread.constant';
import {
  IKnowledgeChatThreadRepository,
  KNOWLEDGE_CHAT_THREAD_REPOSITORY,
} from '../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { KnowledgeChatThreadDetailDto } from '../dtos/knowledge-chat-thread.dto';
import {
  GetKnowledgeChatThreadCommand,
  IGetKnowledgeChatThreadUseCase,
} from '../interfaces/get-knowledge-chat-thread.use-case.interface';
import { IKnowledgeScopeHasherPort, KNOWLEDGE_SCOPE_HASHER_PORT } from '../interfaces/knowledge-scope-hasher.interface';
import { KnowledgeChatThreadMapper } from '../mappers/knowledge-chat-thread.mapper';

@Injectable()
export class GetKnowledgeChatThreadUseCase implements IGetKnowledgeChatThreadUseCase {
  constructor(
    @Inject(KNOWLEDGE_CHAT_THREAD_REPOSITORY)
    private readonly _threadRepository: IKnowledgeChatThreadRepository,
    @Inject(KNOWLEDGE_SCOPE_HASHER_PORT)
    private readonly _scopeHasher: IKnowledgeScopeHasherPort,
  ) {}

  async execute(command: GetKnowledgeChatThreadCommand): Promise<KnowledgeChatThreadDetailDto> {
    const scopeHash = this._scopeHasher.hashScope(command);
    const thread = await this._threadRepository.findByIdForPrincipal(
      command.threadId,
      command.principalType,
      command.principalId,
      scopeHash,
    );

    if (!thread) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_NOT_FOUND);
    }

    return KnowledgeChatThreadMapper.toDetailDto(thread);
  }
}
