import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { CONNECTION_DOMAIN_EVENTS } from '../../../connections/domain/constants/connection.constants';
import { ConnectionAcceptedDomainEvent } from '../../../connections/domain/events/connection-accepted.domain-event';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';

@Injectable()
export class ConnectionAcceptedChatListener {
  private readonly _logger = new Logger(ConnectionAcceptedChatListener.name);

  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepo: IChatConversationRepository,
  ) {}

  @OnEvent(CONNECTION_DOMAIN_EVENTS.ACCEPTED, { async: true })
  async handle(event: ConnectionAcceptedDomainEvent): Promise<void> {
    this._logger.log(
      `Connection ${event.connectionId} accepted: ensuring direct chat for ${event.requesterId} and ${event.recipientId}`,
    );

    const pair = ParticipantPairVO.create({
      userAId: event.requesterId,
      userBId: event.recipientId,
    });
    await this._conversationRepo.findOrCreateDirect(pair);
  }
}
