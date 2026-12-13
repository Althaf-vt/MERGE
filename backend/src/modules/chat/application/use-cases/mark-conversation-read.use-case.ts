import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { MessageDeliveryStatus } from '../../domain/enums/chat.enums';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { IMarkConversationReadUseCase } from '../interfaces/chat-message.use-cases.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';

@Injectable()
export class MarkConversationReadUseCase implements IMarkConversationReadUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  async execute(userId: string, conversationId: string): Promise<void> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }
    if (!conversation.isParticipant(userId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }

    const readResult = await this._messageRepo.markConversationMessagesRead(conversationId, userId, new Date());
    await this._conversationRepo.resetUnreadCount(conversationId, userId, true);

    const totalUnreadCount = await this._conversationRepo.sumUnreadCountsForUser(userId);
    this._realtimeNotifier.notifyUnreadUpdate(userId, { conversationId, totalUnreadCount });

    if (readResult.updatedCount > 0) {
      const partnerId = conversation.getPartnerId(userId);
      this._realtimeNotifier.notifyReceiptUpdate(partnerId, {
        conversationId,
        messageIds: readResult.messageIds,
        deliveryStatus: MessageDeliveryStatus.READ,
        updatedAt: readResult.readAt,
      });
    }
  }
}
