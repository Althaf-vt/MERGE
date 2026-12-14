import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { CONNECTION_DOMAIN_EVENTS } from '../../../connections/domain/constants/connection.constants';
import { PriorityIntroSentDomainEvent } from '../../../connections/domain/events/priority-intro-sent.domain-event';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';
import { CHAT_PRESENCE_SERVICE, IChatPresenceService } from '../interfaces/chat-presence.service.interface';
import { CHAT_PUSH_ALERT_SERVICE, IChatPushAlertService } from '../interfaces/chat-push-alert.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';
import { ChatMessageDtoMapper } from '../mappers/chat-message-dto.mapper';

@Injectable()
export class PriorityIntroSentChatListener {
  private readonly _logger = new Logger(PriorityIntroSentChatListener.name);

  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_PRESENCE_SERVICE) private readonly _presenceService: IChatPresenceService,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
    @Inject(CHAT_PUSH_ALERT_SERVICE) private readonly _pushAlertService: IChatPushAlertService,
  ) {}

  @OnEvent(CONNECTION_DOMAIN_EVENTS.PRIORITY_INTRO_SENT, { async: true })
  async handle(event: PriorityIntroSentDomainEvent): Promise<void> {
    const pair = ParticipantPairVO.create({ userAId: event.senderId, userBId: event.recipientId });
    const conversation = await this._conversationRepo.findOrCreateMessageRequest(
      pair,
      event.senderId,
      event.recipientId,
    );

    if (conversation.isDeclined()) {
      this._logger.log(`Skipping priority intro message for declined conversation ${conversation.id ?? ''}`);
      return;
    }

    const conversationId = conversation.id ?? '';
    const message = ChatMessage.createText({
      conversationId,
      senderId: event.senderId,
      recipientId: event.recipientId,
      body: event.icebreakerMessage,
      now: event.sentAt,
    });
    const saved = await this._messageRepo.create(message);

    const recordParams = {
      messageId: saved.id ?? '',
      senderId: saved.senderId,
      recipientId: saved.recipientId,
      messageType: saved.type,
      previewText: saved.body,
      deliveryStatus: saved.deliveryStatus,
      sentAt: saved.createdAt,
    };

    if (conversation.isRequest()) {
      conversation.recordRequestMessage(recordParams);
    } else {
      conversation.recordMessage(recordParams);
    }

    const effectivePreview = conversation.lastMessagePreview ?? saved.body;
    await this._conversationRepo.recordLatestMessageAndIncrementUnread(conversationId, {
      ...recordParams,
      previewText: effectivePreview,
    });

    const isRecipientOnline = await this._presenceService.isUserOnline(event.recipientId);
    if (isRecipientOnline) {
      this._realtimeNotifier.notifyNewMessage(event.recipientId, ChatMessageDtoMapper.toResponseDto(saved));
      this._realtimeNotifier.notifyConversationUpdated(event.recipientId, {
        conversationId,
        status: conversation.status,
        updatedAt: saved.createdAt,
      });
      const totalUnreadCount = await this._conversationRepo.sumUnreadCountsForUser(event.recipientId);
      this._realtimeNotifier.notifyUnreadUpdate(event.recipientId, { conversationId, totalUnreadCount });
      return;
    }

    if (!conversation.isMutedFor(event.recipientId)) {
      await this._pushAlertService.dispatchNewMessageAlert({
        recipientId: event.recipientId,
        senderId: event.senderId,
        conversationId,
        messageId: saved.id ?? '',
        previewText: effectivePreview,
      });
    }
  }
}
