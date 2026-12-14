import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { ChatConversation } from '../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { MessageDeliveryStatus } from '../../domain/enums/chat.enums';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { ChatMessageResponseDto } from '../dtos/chat-message.dto';
import { CHAT_MEDIA_STORAGE_SERVICE, IChatMediaStorageService } from '../interfaces/chat-media-storage.interface';
import {
  IChatMessageDispatchService,
  PersistAndDispatchOptions,
  PreparedChatSendContext,
} from '../interfaces/chat-message-dispatch.service.interface';
import { CHAT_RATE_LIMIT_CONFIG, ChatRateLimitConfig } from '../interfaces/chat-message.use-cases.interface';
import {
  CHAT_PARTICIPANT_ELIGIBILITY_SERVICE,
  IChatParticipantEligibilityService,
} from '../interfaces/chat-participant-eligibility.service.interface';
import { CHAT_PRESENCE_SERVICE, IChatPresenceService } from '../interfaces/chat-presence.service.interface';
import { CHAT_PUSH_ALERT_SERVICE, IChatPushAlertService } from '../interfaces/chat-push-alert.interface';
import { CHAT_RATE_LIMITER, IChatRateLimiter } from '../interfaces/chat-rate-limiter.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';
import { ChatMessageDtoMapper } from '../mappers/chat-message-dto.mapper';

@Injectable()
export class ChatMessageDispatchService implements IChatMessageDispatchService {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_PARTICIPANT_ELIGIBILITY_SERVICE)
    private readonly _eligibilityService: IChatParticipantEligibilityService,
    @Inject(CHAT_RATE_LIMITER) private readonly _rateLimiter: IChatRateLimiter,
    @Inject(CHAT_RATE_LIMIT_CONFIG) private readonly _rateLimitConfig: ChatRateLimitConfig,
    @Inject(CHAT_PRESENCE_SERVICE) private readonly _presenceService: IChatPresenceService,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
    @Inject(CHAT_PUSH_ALERT_SERVICE) private readonly _pushAlertService: IChatPushAlertService,
    @Inject(CHAT_MEDIA_STORAGE_SERVICE) private readonly _mediaStorage: IChatMediaStorageService,
  ) {}

  async prepareActiveSendContext(
    senderId: string,
    conversationId: string,
    clientMessageId?: string,
  ): Promise<PreparedChatSendContext> {
    const conversation = await this._loadActiveConversation(senderId, conversationId);
    const recipientId = conversation.getPartnerId(senderId);
    await this._eligibilityService.ensureUsersCanChat(senderId, recipientId);

    const normalizedClientId = clientMessageId?.trim();
    if (normalizedClientId) {
      const existing = await this._messageRepo.findByClientMessageId(conversationId, senderId, normalizedClientId);
      if (existing) {
        const existingMessage = await ChatMessageDtoMapper.toHydratedResponseDto(existing, this._mediaStorage);
        return { conversation, recipientId, existingMessage };
      }
    }

    await this._enforceRateLimit(senderId);
    return { conversation, recipientId, existingMessage: null };
  }

  async persistAndDispatch(
    conversation: ChatConversation,
    message: ChatMessage,
    previewText: string,
    options?: PersistAndDispatchOptions,
  ): Promise<ChatMessageResponseDto> {
    const saved = await this._messageRepo.create(message);
    const conversationId = conversation.id ?? saved.conversationId;
    const messageId = saved.id ?? '';
    const recordParams = {
      messageId,
      senderId: saved.senderId,
      recipientId: saved.recipientId,
      messageType: saved.type,
      previewText,
      deliveryStatus: saved.deliveryStatus,
      sentAt: saved.createdAt,
    };

    if (conversation.isRequest()) {
      conversation.recordRequestMessage(recordParams);
    } else {
      conversation.recordMessage(recordParams);
    }

    const effectivePreview = conversation.lastMessagePreview ?? previewText;
    await this._conversationRepo.recordLatestMessageAndIncrementUnread(conversationId, {
      ...recordParams,
      previewText: effectivePreview,
    });

    const isRecipientOnline = await this._presenceService.isUserOnline(saved.recipientId);
    if (isRecipientOnline) {
      return this._deliverOnlineMessage(conversation, saved, options?.notifyConversationUpdated ?? false);
    }

    if (!conversation.isMutedFor(saved.recipientId)) {
      await this._pushAlertService.dispatchNewMessageAlert({
        recipientId: saved.recipientId,
        senderId: saved.senderId,
        conversationId,
        messageId,
        previewText: effectivePreview,
      });
    }

    return ChatMessageDtoMapper.toHydratedResponseDto(saved, this._mediaStorage);
  }

  private async _loadActiveConversation(senderId: string, conversationId: string): Promise<ChatConversation> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }
    if (!conversation.isParticipant(senderId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }
    if (!conversation.isActive()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_ACTIVE);
    }
    return conversation;
  }

  private async _enforceRateLimit(senderId: string): Promise<void> {
    const rateLimit = await this._rateLimiter.consume(
      CHAT_POLICY.RATE_LIMIT_SCOPE_MESSAGE,
      senderId,
      this._rateLimitConfig.maxMessages,
      this._rateLimitConfig.windowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }
  }

  private async _deliverOnlineMessage(
    conversation: ChatConversation,
    saved: ChatMessage,
    notifyConversationUpdated: boolean,
  ): Promise<ChatMessageResponseDto> {
    const conversationId = conversation.id ?? saved.conversationId;
    const messageId = saved.id ?? '';
    const deliveredAt = new Date();
    await this._messageRepo.markDeliveredByIds(saved.recipientId, [messageId], deliveredAt);
    saved.markDelivered(deliveredAt);
    await this._conversationRepo.markLastMessageStatusIfMatches(
      conversationId,
      messageId,
      MessageDeliveryStatus.DELIVERED,
    );

    const responseDto = await ChatMessageDtoMapper.toHydratedResponseDto(saved, this._mediaStorage);
    this._realtimeNotifier.notifyNewMessage(saved.recipientId, responseDto);
    if (notifyConversationUpdated) {
      this._realtimeNotifier.notifyConversationUpdated(saved.recipientId, {
        conversationId,
        status: conversation.status,
        updatedAt: saved.createdAt,
      });
    }
    this._realtimeNotifier.notifyReceiptUpdate(saved.senderId, {
      conversationId,
      messageIds: [messageId],
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      updatedAt: deliveredAt,
    });
    const totalUnreadCount = await this._conversationRepo.sumUnreadCountsForUser(saved.recipientId);
    this._realtimeNotifier.notifyUnreadUpdate(saved.recipientId, { conversationId, totalUnreadCount });
    return responseDto;
  }
}
