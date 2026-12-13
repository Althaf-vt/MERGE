import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_REDIS_KEYS } from '../../domain/constants/chat.constants';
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
import { ChatMessageResponseDto, SendChatMessageDto } from '../dtos/chat-message.dto';
import {
  CHAT_RATE_LIMIT_CONFIG,
  ChatRateLimitConfig,
  ISendChatMessageUseCase,
} from '../interfaces/chat-message.use-cases.interface';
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
export class SendChatMessageUseCase implements ISendChatMessageUseCase {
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
  ) {}

  async execute(senderId: string, dto: SendChatMessageDto): Promise<ChatMessageResponseDto> {
    const conversation = await this._loadActiveConversation(senderId, dto.conversationId);
    const recipientId = conversation.getPartnerId(senderId);
    await this._eligibilityService.ensureUsersCanChat(senderId, recipientId);

    const clientMessageId = dto.clientMessageId?.trim();
    const duplicate = await this._findIdempotentMessage(dto.conversationId, senderId, clientMessageId);
    if (duplicate) {
      return duplicate;
    }

    await this._enforceRateLimit(senderId);

    const saved = await this._persistMessageAndConversation(
      conversation,
      senderId,
      recipientId,
      dto.body,
      clientMessageId,
    );
    const previewText = conversation.lastMessagePreview ?? saved.body;
    const isRecipientOnline = await this._presenceService.isUserOnline(recipientId);

    if (isRecipientOnline) {
      return this._deliverOnlineMessage(conversation.id ?? dto.conversationId, saved);
    }

    await this._pushAlertService.dispatchNewMessageAlert({
      recipientId,
      senderId,
      conversationId: conversation.id ?? dto.conversationId,
      messageId: saved.id ?? '',
      previewText,
    });
    return ChatMessageDtoMapper.toResponseDto(saved);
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

  private async _findIdempotentMessage(
    conversationId: string,
    senderId: string,
    clientMessageId?: string,
  ): Promise<ChatMessageResponseDto | null> {
    if (!clientMessageId) return null;
    const existing = await this._messageRepo.findByClientMessageId(conversationId, senderId, clientMessageId);
    return existing ? ChatMessageDtoMapper.toResponseDto(existing) : null;
  }

  private async _enforceRateLimit(senderId: string): Promise<void> {
    const rateLimit = await this._rateLimiter.consume(
      CHAT_REDIS_KEYS.RATE_LIMIT_SCOPE_MESSAGE,
      senderId,
      this._rateLimitConfig.maxMessages,
      this._rateLimitConfig.windowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }
  }

  private async _persistMessageAndConversation(
    conversation: ChatConversation,
    senderId: string,
    recipientId: string,
    body: string,
    clientMessageId?: string,
  ): Promise<ChatMessage> {
    const conversationId = conversation.id ?? '';
    const message = ChatMessage.createText({
      conversationId,
      senderId,
      recipientId,
      body,
      clientMessageId,
    });
    const saved = await this._messageRepo.create(message);
    const messageId = saved.id ?? '';

    conversation.recordMessage({
      messageId,
      senderId,
      recipientId,
      messageType: saved.type,
      previewText: saved.body,
      deliveryStatus: saved.deliveryStatus,
      sentAt: saved.createdAt,
    });

    await this._conversationRepo.recordLatestMessageAndIncrementUnread(conversationId, {
      messageId,
      senderId,
      recipientId,
      messageType: saved.type,
      previewText: conversation.lastMessagePreview ?? saved.body,
      deliveryStatus: saved.deliveryStatus,
      sentAt: saved.createdAt,
    });

    return saved;
  }

  private async _deliverOnlineMessage(conversationId: string, saved: ChatMessage): Promise<ChatMessageResponseDto> {
    const messageId = saved.id ?? '';
    const deliveredAt = new Date();
    await this._messageRepo.markDeliveredByIds(saved.recipientId, [messageId], deliveredAt);
    saved.markDelivered(deliveredAt);
    await this._conversationRepo.markLastMessageStatusIfMatches(
      conversationId,
      messageId,
      MessageDeliveryStatus.DELIVERED,
    );

    const responseDto = ChatMessageDtoMapper.toResponseDto(saved);
    this._realtimeNotifier.notifyNewMessage(saved.recipientId, responseDto);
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
