import { ChatConversation } from '../../domain/entities/chat-conversation.entity';
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';

export const CONVERSATION_PREFERENCE_SERVICE = 'CONVERSATION_PREFERENCE_SERVICE';

export interface IConversationPreferenceService {
  updatePreference(
    userId: string,
    conversationId: string,
    applyDomainMutation: (conversation: ChatConversation, now: Date) => void,
    persistMutation: (now: Date) => Promise<ChatConversation | null>,
  ): Promise<ChatConversationPreviewDto>;
}
