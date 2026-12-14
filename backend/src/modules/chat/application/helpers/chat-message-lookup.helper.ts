import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { IChatConversationRepository } from '../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../domain/interfaces/chat-message-repository.interface';

export async function loadParticipantChatMessage(
  conversationRepo: IChatConversationRepository,
  messageRepo: IChatMessageRepository,
  userId: string,
  conversationId: string,
  messageId: string,
): Promise<ChatMessage> {
  const conversation = await conversationRepo.findById(conversationId);
  if (!conversation) {
    throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
  }
  if (!conversation.isParticipant(userId)) {
    throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
  }

  const message = await messageRepo.findById(messageId);
  if (!message || message.conversationId !== conversationId) {
    throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.MESSAGE_NOT_FOUND);
  }
  if (!message.isParticipant(userId)) {
    throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
  }

  return message;
}
