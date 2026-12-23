import {
  KnowledgeChatPrincipalType,
  KnowledgeChatThread,
  KnowledgeChatThreadMessage,
  KnowledgeChatThreadSummary,
} from './knowledge-chat-thread.types';

export const KNOWLEDGE_CHAT_THREAD_REPOSITORY = 'KNOWLEDGE_CHAT_THREAD_REPOSITORY';

export interface CreateKnowledgeChatThreadInput {
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly scopeHash: string;
  readonly title: string;
  readonly lastMessagePreview: string;
  readonly messages: readonly KnowledgeChatThreadMessage[];
  readonly lastActivityAt: Date;
  readonly expiresAt: Date;
}

export interface AppendKnowledgeChatTurnInput {
  readonly threadId: string;
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly scopeHash: string;
  readonly lastMessagePreview: string;
  readonly messages: readonly KnowledgeChatThreadMessage[];
  readonly lastActivityAt: Date;
  readonly expiresAt: Date;
}

export interface IKnowledgeChatThreadRepository {
  listByPrincipal(
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
    limit: number,
  ): Promise<readonly KnowledgeChatThreadSummary[]>;

  findByIdForPrincipal(
    threadId: string,
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
  ): Promise<KnowledgeChatThread | null>;

  createThread(input: CreateKnowledgeChatThreadInput): Promise<KnowledgeChatThread>;

  appendTurn(input: AppendKnowledgeChatTurnInput): Promise<KnowledgeChatThread | null>;

  renameThread(
    threadId: string,
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
    title: string,
  ): Promise<KnowledgeChatThreadSummary | null>;

  deleteThread(
    threadId: string,
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
  ): Promise<boolean>;

  pruneExcessThreads(
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
    maxThreads: number,
  ): Promise<void>;
}
