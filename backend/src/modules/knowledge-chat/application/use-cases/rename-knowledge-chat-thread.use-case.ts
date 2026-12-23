import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  KNOWLEDGE_CHAT_THREAD_ERRORS,
  KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH,
} from '../../domain/constants/knowledge-chat-thread.constant';
import {
  IKnowledgeChatThreadRepository,
  KNOWLEDGE_CHAT_THREAD_REPOSITORY,
} from '../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { KnowledgeChatThreadSummaryDto } from '../dtos/knowledge-chat-thread.dto';
import { IKnowledgeScopeHasherPort, KNOWLEDGE_SCOPE_HASHER_PORT } from '../interfaces/knowledge-scope-hasher.interface';
import {
  IRenameKnowledgeChatThreadUseCase,
  RenameKnowledgeChatThreadCommand,
} from '../interfaces/rename-knowledge-chat-thread.use-case.interface';
import { KnowledgeChatThreadMapper } from '../mappers/knowledge-chat-thread.mapper';

@Injectable()
export class RenameKnowledgeChatThreadUseCase implements IRenameKnowledgeChatThreadUseCase {
  constructor(
    @Inject(KNOWLEDGE_CHAT_THREAD_REPOSITORY)
    private readonly _threadRepository: IKnowledgeChatThreadRepository,
    @Inject(KNOWLEDGE_SCOPE_HASHER_PORT)
    private readonly _scopeHasher: IKnowledgeScopeHasherPort,
  ) {}

  async execute(command: RenameKnowledgeChatThreadCommand): Promise<KnowledgeChatThreadSummaryDto> {
    const normalizedTitle = command.title.trim();
    if (!normalizedTitle) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_THREAD_ERRORS.INVALID_THREAD_TITLE);
    }
    if (normalizedTitle.length > KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_TITLE_TOO_LONG);
    }

    const scopeHash = this._scopeHasher.hashScope(command);
    const updated = await this._threadRepository.renameThread(
      command.threadId,
      command.principalType,
      command.principalId,
      scopeHash,
      normalizedTitle,
    );

    if (!updated) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_NOT_FOUND);
    }

    return KnowledgeChatThreadMapper.toSummaryDto(updated);
  }
}
