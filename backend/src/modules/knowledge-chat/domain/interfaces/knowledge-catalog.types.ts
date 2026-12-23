export type KnowledgeAudience = 'member' | 'admin';

export type KnowledgeDocumentStatus = 'processing' | 'ready' | 'removing' | 'failed' | 'withdrawn';

export type KnowledgePendingOperationType = 'upload' | 'replace' | 're-embed' | 'delete';

export interface KnowledgePendingOperation {
  readonly operationId: string;
  readonly type: KnowledgePendingOperationType;
  readonly targetRevision: number;
  readonly targetBuildId: string;
  readonly startedAt: string;
}

export interface KnowledgeCatalogEntry {
  readonly documentId: string;
  readonly title: string;
  readonly audience: KnowledgeAudience;
  readonly requiredAccessGroup: string;
  readonly effectiveFrom: string | null;
  readonly effectiveUntil: string | null;
  readonly privateSourceKey: string;
  readonly contentRevision: number;
  readonly activeBuildId: string | null;
  readonly activeProfileId: string | null;
  readonly pendingOperation: KnowledgePendingOperation | null;
  readonly status: KnowledgeDocumentStatus;
  readonly updatedAt: string;
  readonly updatedByAdminId: string;
}

export interface KnowledgeCatalogDocument {
  readonly version: number;
  readonly updatedAt: string;
  readonly entries: readonly KnowledgeCatalogEntry[];
}
