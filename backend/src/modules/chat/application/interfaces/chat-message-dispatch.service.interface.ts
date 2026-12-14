import { ChatConversation } from '../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { ChatMessageResponseDto } from '../dtos/chat-message.dto';

export const CHAT_MESSAGE_DISPATCH_SERVICE = 'CHAT_MESSAGE_DISPATCH_SERVICE';

export interface PreparedChatSendContext {
  readonly conversation: ChatConversation;
  readonly recipientId: string;
  readonly existingMessage: ChatMessageResponseDto | null;
}

export interface PersistAndDispatchOptions {
  readonly notifyConversationUpdated?: boolean;
}

export interface IChatMessageDispatchService {
  prepareActiveSendContext(
    senderId: string,
    conversationId: string,
    clientMessageId?: string,
  ): Promise<PreparedChatSendContext>;
  persistAndDispatch(
    conversation: ChatConversation,
    message: ChatMessage,
    previewText: string,
    options?: PersistAndDispatchOptions,
  ): Promise<ChatMessageResponseDto>;
}
