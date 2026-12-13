import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CONNECTIONS_FACADE,
  IConnectionsFacade,
} from '../../../connections/application/interfaces/connections-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_REDIS_KEYS } from '../../domain/constants/chat.constants';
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
    @Inject(CONNECTIONS_FACADE) private readonly _connectionsFacade: IConnectionsFacade,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(CHAT_RATE_LIMITER) private readonly _rateLimiter: IChatRateLimiter,
    @Inject(CHAT_RATE_LIMIT_CONFIG) private readonly _rateLimitConfig: ChatRateLimitConfig,
    @Inject(CHAT_PRESENCE_SERVICE) private readonly _presenceService: IChatPresenceService,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
    @Inject(CHAT_PUSH_ALERT_SERVICE) private readonly _pushAlertService: IChatPushAlertService,
  ) {}

  async execute(senderId: string, dto: SendChatMessageDto): Promise<ChatMessageResponseDto> {
    const conversation = await this._conversationRepo.findById(dto.conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }
    if (!conversation.isParticipant(senderId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }
    if (!conversation.isActive()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_ACTIVE);
    }

    const recipientId = conversation.getPartnerId(senderId);
    const [isMatched, isBlocked, isInteractable] = await Promise.all([
      this._connectionsFacade.areUsersMatched(senderId, recipientId),
      this._publicProfileFacade.isBlockedBetween(senderId, recipientId),
      this._publicProfileFacade.isProfileInteractable(recipientId),
    ]);

    if (!isMatched) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.USERS_NOT_MATCHED);
    }
    if (isBlocked) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.USERS_BLOCKED);
    }
    if (!isInteractable) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, CHAT_ERROR_MESSAGES.TARGET_USER_UNAVAILABLE);
    }

    const clientMessageId = dto.clientMessageId?.trim();
    if (clientMessageId) {
      const existing = await this._messageRepo.findByClientMessageId(dto.conversationId, senderId, clientMessageId);
      if (existing) {
        return ChatMessageDtoMapper.toResponseDto(existing);
      }
    }

    const rateLimit = await this._rateLimiter.consume(
      CHAT_REDIS_KEYS.RATE_LIMIT_SCOPE_MESSAGE,
      senderId,
      this._rateLimitConfig.maxMessages,
      this._rateLimitConfig.windowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }

    const message = ChatMessage.createText({
      conversationId: dto.conversationId,
      senderId,
      recipientId,
      body: dto.body,
      clientMessageId,
    });
    const saved = await this._messageRepo.create(message);
    const messageId = saved.id ?? '';
    const conversationId = conversation.id ?? dto.conversationId;

    conversation.recordMessage({
      messageId,
      senderId,
      recipientId,
      messageType: saved.type,
      previewText: saved.body,
      deliveryStatus: saved.deliveryStatus,
      sentAt: saved.createdAt,
    });
    const previewText = conversation.lastMessagePreview ?? saved.body;

    await this._conversationRepo.recordLatestMessageAndIncrementUnread(conversationId, {
      messageId,
      senderId,
      recipientId,
      messageType: saved.type,
      previewText,
      deliveryStatus: saved.deliveryStatus,
      sentAt: saved.createdAt,
    });

    const isRecipientOnline = await this._presenceService.isUserOnline(recipientId);
    if (isRecipientOnline) {
      const deliveredAt = new Date();
      await this._messageRepo.markDeliveredByIds(recipientId, [messageId], deliveredAt);
      saved.markDelivered(deliveredAt);
      await this._conversationRepo.markLastMessageStatusIfMatches(
        conversationId,
        messageId,
        MessageDeliveryStatus.DELIVERED,
      );

      const responseDto = ChatMessageDtoMapper.toResponseDto(saved);
      this._realtimeNotifier.notifyNewMessage(recipientId, responseDto);
      this._realtimeNotifier.notifyReceiptUpdate(senderId, {
        conversationId,
        messageIds: [messageId],
        deliveryStatus: MessageDeliveryStatus.DELIVERED,
        updatedAt: deliveredAt,
      });
      const totalUnreadCount = await this._conversationRepo.sumUnreadCountsForUser(recipientId);
      this._realtimeNotifier.notifyUnreadUpdate(recipientId, { conversationId, totalUnreadCount });
      return responseDto;
    }

    await this._pushAlertService.dispatchNewMessageAlert({
      recipientId,
      senderId,
      conversationId,
      messageId,
      previewText,
    });
    return ChatMessageDtoMapper.toResponseDto(saved);
  }
}
