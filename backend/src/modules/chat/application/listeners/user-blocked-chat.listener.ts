import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { USER_DOMAIN_EVENTS } from '../../../users/domain/constants/user-events.constant';
import { UserBlockedDomainEvent } from '../../../users/domain/events/user-blocked.domain-event';
import { UserUnblockedDomainEvent } from '../../../users/domain/events/user-unblocked.domain-event';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';

@Injectable()
export class UserBlockedChatListener {
  private readonly _logger = new Logger(UserBlockedChatListener.name);

  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  @OnEvent(USER_DOMAIN_EVENTS.BLOCKED, { async: true })
  async handle(event: UserBlockedDomainEvent): Promise<void> {
    this._logger.log(`User ${event.blockerId} blocked ${event.blockedId}: syncing chat state`);
    const pair = ParticipantPairVO.create({ userAId: event.blockerId, userBId: event.blockedId });

    const declined = await this._conversationRepo.declinePendingRequestBetween(pair, event.occuredOn);
    const target = declined ?? (await this._conversationRepo.findByParticipantPair(pair));
    if (!target) {
      return;
    }

    const conversationId = target.id ?? '';
    const payload = {
      conversationId,
      status: target.status,
      updatedAt: target.updatedAt,
    };
    this._realtimeNotifier.notifyConversationUpdated(event.blockerId, payload);
    this._realtimeNotifier.notifyConversationUpdated(event.blockedId, payload);

    if (declined) {
      const blockedUnread = await this._conversationRepo.sumUnreadCountsForUser(event.blockedId);
      this._realtimeNotifier.notifyUnreadUpdate(event.blockedId, {
        conversationId,
        totalUnreadCount: blockedUnread,
      });
    }
  }

  @OnEvent(USER_DOMAIN_EVENTS.UNBLOCKED, { async: true })
  async handleUnblocked(event: UserUnblockedDomainEvent): Promise<void> {
    this._logger.log(`User ${event.blockerId} unblocked ${event.blockedId}: refreshing chat state`);
    const pair = ParticipantPairVO.create({ userAId: event.blockerId, userBId: event.blockedId });
    const existing = await this._conversationRepo.findByParticipantPair(pair);
    if (!existing) {
      return;
    }

    const payload = {
      conversationId: existing.id ?? '',
      status: existing.status,
      updatedAt: existing.updatedAt,
    };
    this._realtimeNotifier.notifyConversationUpdated(event.blockerId, payload);
    this._realtimeNotifier.notifyConversationUpdated(event.blockedId, payload);
  }
}
