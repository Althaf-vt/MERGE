export type KnowledgeChatOutcome = 'answered' | 'navigate' | 'clarify' | 'blocked' | 'insufficient_evidence';

export type KnowledgeNavigationTarget = 'billing' | 'support' | 'appeal' | 'admin_reports';

export type KnowledgeChatThreadMessageRole = 'user' | 'assistant';

export interface KnowledgeNavigationLinkDto {
    readonly target: KnowledgeNavigationTarget;
    readonly label: string;
}

export interface KnowledgeCitation {
    readonly id: string;
    readonly title: string;
    readonly revision: number;
    readonly section: string | null;
    readonly page: number | null;
}

export interface KnowledgeChatHistoryTurn {
    readonly role: KnowledgeChatThreadMessageRole;
    readonly text: string;
}

export interface AskKnowledgeQuestionPayload {
    readonly question: string;
    readonly threadId?: string;
    readonly topic?: string;
    readonly history?: readonly KnowledgeChatHistoryTurn[];
}

export interface KnowledgeAskResponseDto {
    readonly requestId: string;
    readonly threadId?: string;
    readonly outcome: KnowledgeChatOutcome;
    readonly answer: string;
    readonly citations: readonly KnowledgeCitation[];
    readonly navigation: readonly KnowledgeNavigationLinkDto[];
}

export interface KnowledgeChatThreadSummaryDto {
    readonly id: string;
    readonly title: string;
    readonly lastMessagePreview: string;
    readonly messageCount: number;
    readonly lastActivityAt: string;
    readonly expiresAt: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface KnowledgeChatThreadMessageDto {
    readonly messageId: string;
    readonly role: KnowledgeChatThreadMessageRole;
    readonly content: string;
    readonly outcome?: KnowledgeChatOutcome;
    readonly citations?: readonly KnowledgeCitation[];
    readonly navigation?: readonly KnowledgeNavigationLinkDto[];
    readonly createdAt: string;
}

export interface KnowledgeChatThreadDetailDto {
    readonly id: string;
    readonly title: string;
    readonly lastMessagePreview: string;
    readonly messageCount: number;
    readonly messages: readonly KnowledgeChatThreadMessageDto[];
    readonly lastActivityAt: string;
    readonly expiresAt: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface RenameKnowledgeChatThreadPayload {
    readonly threadId: string;
    readonly title: string;
}
