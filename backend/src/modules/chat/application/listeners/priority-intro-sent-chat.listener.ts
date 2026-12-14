import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { CONNECTION_DOMAIN_EVENTS } from '../../../connections/domain/constants/connection.constants';
import { PriorityIntroSentDomainEvent } from '../../../connections/domain/events/priority-intro-sent.domain-event';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';
import {
  CHAT_MESSAGE_DISPATCH_SERVICE,
  IChatMessageDispatchService,
} from '../interfaces/chat-message-dispatch.service.interface';

@Injectable()
export class PriorityIntroSentChatListener {
  private readonly _logger = new Logger(PriorityIntroSentChatListener.name);

  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_DISPATCH_SERVICE) private readonly _dispatchService: IChatMessageDispatchService,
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

    await this._dispatchService.persistAndDispatch(conversation, message, message.body, {
      notifyConversationUpdated: true,
    });
  }
}
