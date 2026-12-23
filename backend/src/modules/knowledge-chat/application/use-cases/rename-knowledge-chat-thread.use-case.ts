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
import {
  IRenameKnowledgeChatThreadUseCase,
  RenameKnowledgeChatThreadCommand,
} from '../interfaces/rename-knowledge-chat-thread.use-case.interface';
import { KnowledgeChatThreadMapper } from '../mappers/knowledge-chat-thread.mapper';
import { computeKnowledgeScopeHash } from './knowledge-chat-scope.helper';

@Injectable()
export class RenameKnowledgeChatThreadUseCase implements IRenameKnowledgeChatThreadUseCase {
  constructor(
    @Inject(KNOWLEDGE_CHAT_THREAD_REPOSITORY)
    private readonly _threadRepository: IKnowledgeChatThreadRepository,
  ) {}

  async execute(command: RenameKnowledgeChatThreadCommand): Promise<KnowledgeChatThreadSummaryDto> {
    const normalizedTitle = command.title.trim();
    if (!normalizedTitle) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_THREAD_ERRORS.INVALID_THREAD_TITLE);
    }
    if (normalizedTitle.length > KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_TITLE_TOO_LONG);
    }

    const scopeHash = computeKnowledgeScopeHash(command);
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
