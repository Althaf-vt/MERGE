import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { GetConversationMessagesQueryDto, PaginatedChatMessagesDto } from '../dtos/chat-message.dto';
import { CHAT_MEDIA_STORAGE_SERVICE, IChatMediaStorageService } from '../interfaces/chat-media-storage.interface';
import { IGetConversationMessagesUseCase } from '../interfaces/chat-message.use-cases.interface';
import { ChatMessageDtoMapper } from '../mappers/chat-message-dto.mapper';

@Injectable()
export class GetConversationMessagesUseCase implements IGetConversationMessagesUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY)
    private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_MEDIA_STORAGE_SERVICE)
    private readonly _mediaStorage: IChatMediaStorageService,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
    query: GetConversationMessagesQueryDto,
  ): Promise<PaginatedChatMessagesDto> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }
    if (!conversation.isParticipant(userId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }

    const page = query.page ?? CHAT_POLICY.DEFAULT_PAGE;
    const limit = Math.min(query.limit ?? CHAT_POLICY.DEFAULT_MESSAGES_LIMIT, CHAT_POLICY.MAX_MESSAGES_LIMIT);
    const messagesPage = await this._messageRepo.findPaginatedByConversation({
      conversationId,
      page,
      limit,
    });

    return ChatMessageDtoMapper.toHydratedPaginatedDto(messagesPage, this._mediaStorage);
  }
}
