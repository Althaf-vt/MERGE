import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CONNECTIONS_FACADE,
  IConnectionsFacade,
} from '../../../connections/application/interfaces/connections-facade.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { IDeclineMessageRequestUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';

@Injectable()
export class DeclineMessageRequestUseCase implements IDeclineMessageRequestUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CONNECTIONS_FACADE) private readonly _connectionsFacade: IConnectionsFacade,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  async execute(userId: string, conversationId: string): Promise<void> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }

    const now = new Date();
    conversation.declineRequest(userId, now);

    const updated = await this._conversationRepo.declineMessageRequest(conversationId, userId, now);
    if (!updated) {
      throw new DomainException(ErrorCode.CONFLICT, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_A_REQUEST);
    }

    const initiatorId = updated.requestInitiatorId ?? updated.getPartnerId(userId);
    await this._connectionsFacade.declinePendingConnection(initiatorId, userId);

    const totalUnreadCount = await this._conversationRepo.sumUnreadCountsForUser(userId);
    this._realtimeNotifier.notifyUnreadUpdate(userId, { conversationId, totalUnreadCount });
    this._realtimeNotifier.notifyConversationUpdated(userId, {
      conversationId,
      status: updated.status,
      updatedAt: updated.updatedAt,
    });
  }
}
