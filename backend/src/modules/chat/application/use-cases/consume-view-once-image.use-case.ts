import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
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
  IConsumeViewOnceImageUseCase,
} from '../interfaces/chat-message.use-cases.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';
import { ChatMessageDtoMapper } from '../mappers/chat-message-dto.mapper';

@Injectable()
export class ConsumeViewOnceImageUseCase implements IConsumeViewOnceImageUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_MEDIA_STORAGE_SERVICE) private readonly _mediaStorage: IChatMediaStorageService,
    @Inject(CHAT_MEDIA_PRESIGN_CONFIG) private readonly _presignConfig: ChatMediaPresignConfig,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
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

    const consumedAt = new Date();
    message.consumeViewOnce(userId, consumedAt);

    const locked = await this._messageRepo.consumeViewOnceAtomically(messageId, userId, consumedAt);
    if (!locked) {
      throw new DomainException(ErrorCode.CONFLICT, CHAT_ERROR_MESSAGES.VIEW_ONCE_ALREADY_CONSUMED);
    }
    if (!locked.mediaKey) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.MEDIA_KEY_REQUIRED);
    }

    const ttl = this._presignConfig.viewOncePresignTtlSeconds;
    const mediaUrl = await this._mediaStorage.presignChatImage(locked.mediaKey, ttl);

    const payload = {
      conversationId,
      messageId: locked.id ?? messageId,
      consumedBy: userId,
      consumedAt: locked.viewOnceConsumedAt ?? consumedAt,
    };
    this._realtimeNotifier.notifyViewOnceConsumed(locked.senderId, payload);
    this._realtimeNotifier.notifyViewOnceConsumed(locked.recipientId, payload);

    return ChatMessageDtoMapper.toMediaPresignDto(
      locked.id ?? messageId,
      mediaUrl,
      true,
      locked.viewOnceConsumedAt,
      ttl,
    );
  }
}
