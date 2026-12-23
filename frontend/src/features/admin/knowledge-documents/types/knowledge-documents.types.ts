export type KnowledgeAudience = 'member' | 'admin';

export type KnowledgeDocumentStatus = 'processing' | 'ready' | 'removing' | 'failed' | 'withdrawn';

export type KnowledgePendingOperationType = 'upload' | 'replace' | 're-embed' | 'delete';

export interface KnowledgePendingOperationDto {
    readonly operationId: string;
    readonly type: KnowledgePendingOperationType;
    readonly targetRevision: number;
    readonly targetBuildId: string;
    readonly startedAt: string;
}

export interface KnowledgeDocumentItemDto {
    readonly documentId: string;
    readonly title: string;
    readonly audience: KnowledgeAudience;
    readonly requiredAccessGroup: string;
    readonly effectiveFrom: string | null;
    readonly effectiveUntil: string | null;
    readonly contentRevision: number;
    readonly activeBuildId: string | null;
    readonly activeProfileId: string | null;
    readonly pendingOperation: KnowledgePendingOperationDto | null;
    readonly status: KnowledgeDocumentStatus;
    readonly updatedAt: string;
    readonly updatedByAdminId: string;
}

export interface KnowledgeDocumentOperationAcceptedDto {
    readonly documentId: string;
    readonly operationId: string;
    readonly status: KnowledgeDocumentStatus;
}

export interface UploadKnowledgeDocumentPayload {
    readonly file: File;
    readonly title: string;
    readonly audience: KnowledgeAudience;
    readonly requiredAccessGroup: string;
    readonly effectiveFrom?: string;
    readonly effectiveUntil?: string;
    readonly operationKey?: string;
}

export interface ReplaceKnowledgeDocumentPayload {
    readonly documentId: string;
    readonly file: File;
    readonly operationKey?: string;
}

export interface DeleteKnowledgeDocumentPayload {
    readonly documentId: string;
    readonly confirmTitle: string;
    readonly operationKey?: string;
}

export interface ReEmbedKnowledgeDocumentPayload {
    readonly documentId: string;
    readonly operationKey?: string;
}
