import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { MessageType } from '../../domain/enums/chat.enums';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { ChatMediaPresignResponseDto } from '../dtos/chat-message.dto';
import { CHAT_MEDIA_STORAGE_SERVICE, IChatMediaStorageService } from '../interfaces/chat-media-storage.interface';
import {
  CHAT_MEDIA_PRESIGN_CONFIG,
  ChatMediaPresignConfig,
  IGetChatMessageMediaUrlUseCase,
} from '../interfaces/chat-message.use-cases.interface';
import { ChatMessageDtoMapper } from '../mappers/chat-message-dto.mapper';

@Injectable()
export class GetChatMessageMediaUrlUseCase implements IGetChatMessageMediaUrlUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_MEDIA_STORAGE_SERVICE) private readonly _mediaStorage: IChatMediaStorageService,
    @Inject(CHAT_MEDIA_PRESIGN_CONFIG) private readonly _presignConfig: ChatMediaPresignConfig,
  ) {}

  async execute(userId: string, conversationId: string, messageId: string): Promise<ChatMediaPresignResponseDto> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }
    if (!conversation.isParticipant(userId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }

    const message = await this._messageRepo.findById(messageId);
    if (!message || message.conversationId !== conversationId) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.MESSAGE_NOT_FOUND);
    }
    if (!message.isParticipant(userId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }
    if (!message.isImageMessage()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MESSAGE_NOT_IMAGE);
    }
    if (message.type === MessageType.VIEW_ONCE_IMAGE || message.isViewOnce) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.VIEW_ONCE_DIRECT_PRESIGN_FORBIDDEN);
    }
    if (!message.mediaKey) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.MEDIA_KEY_REQUIRED);
    }

    const ttl = this._presignConfig.imagePresignTtlSeconds;
    const mediaUrl = await this._mediaStorage.presignChatImage(message.mediaKey, ttl);
    return ChatMessageDtoMapper.toMediaPresignDto(message.id ?? messageId, mediaUrl, false, null, ttl);
  }
}
