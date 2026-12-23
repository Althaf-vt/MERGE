import {
  KNOWLEDGE_CHAT_PRINCIPAL_TYPES,
  KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES,
} from '../constants/knowledge-chat-thread.constant';
import {
  KnowledgeChatOutcome,
  KnowledgeCitation,
  KnowledgeNavigationLink,
} from './knowledge-chat.types';

export type KnowledgeChatPrincipalType =
  (typeof KNOWLEDGE_CHAT_PRINCIPAL_TYPES)[keyof typeof KNOWLEDGE_CHAT_PRINCIPAL_TYPES];

export type KnowledgeChatThreadMessageRole =
  (typeof KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES)[keyof typeof KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES];

export interface KnowledgeChatThreadMessage {
  readonly messageId: string;
  readonly role: KnowledgeChatThreadMessageRole;
  readonly content: string;
  readonly outcome?: KnowledgeChatOutcome;
  readonly citations?: readonly KnowledgeCitation[];
  readonly navigation?: readonly KnowledgeNavigationLink[];
  readonly createdAt: Date;
}

export interface KnowledgeChatThreadSummary {
  readonly id: string;
  readonly title: string;
  readonly lastMessagePreview: string;
  readonly messageCount: number;
  readonly lastActivityAt: Date;
  readonly expiresAt: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface KnowledgeChatThread {
  readonly id: string;
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly scopeHash: string;
  readonly title: string;
  readonly lastMessagePreview: string;
  readonly messageCount: number;
  readonly messages: readonly KnowledgeChatThreadMessage[];
  readonly lastActivityAt: Date;
  readonly expiresAt: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
