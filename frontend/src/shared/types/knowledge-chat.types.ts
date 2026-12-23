export type KnowledgeChatOutcome = 'answered' | 'navigate' | 'clarify' | 'blocked' | 'insufficient_evidence';

export type KnowledgeNavigationTarget = 'billing' | 'support' | 'appeal' | 'admin_reports';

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
    readonly role: 'user' | 'assistant';
    readonly text: string;
}

export interface AskKnowledgeQuestionPayload {
    readonly question: string;
    readonly topic?: string;
    readonly history?: readonly KnowledgeChatHistoryTurn[];
}

export interface KnowledgeAskResponseDto {
    readonly requestId: string;
    readonly outcome: KnowledgeChatOutcome;
    readonly answer: string;
    readonly citations: readonly KnowledgeCitation[];
    readonly navigation: readonly KnowledgeNavigationLinkDto[];
}
