import { KnowledgeAudience, KnowledgeDocumentStatus, KnowledgePendingOperation } from './knowledge-catalog.types';

export interface KnowledgeDocumentProps {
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

export type KnowledgeDocumentSnapshot = KnowledgeDocumentProps;

export interface UploadKnowledgeDocumentProps {
  readonly documentId: string;
  readonly title: string;
  readonly audience: KnowledgeAudience;
  readonly requiredAccessGroup: string;
  readonly effectiveFrom: string | null;
  readonly effectiveUntil: string | null;
  readonly privateSourceKey: string;
  readonly operationId: string;
  readonly targetBuildId: string;
  readonly adminId: string;
  readonly nowIso: string;
}

export interface ReplaceKnowledgeDocumentProps {
  readonly privateSourceKey: string;
  readonly operationId: string;
  readonly targetBuildId: string;
  readonly adminId: string;
  readonly nowIso: string;
}

export interface ReEmbedKnowledgeDocumentProps {
  readonly privateSourceKey: string;
  readonly operationId: string;
  readonly targetBuildId: string;
  readonly adminId: string;
  readonly nowIso: string;
}

export interface DeleteKnowledgeDocumentProps {
  readonly operationId: string;
  readonly targetBuildId: string;
  readonly adminId: string;
  readonly nowIso: string;
}

export interface CompleteKnowledgeBuildProps {
  readonly operationId: string;
  readonly buildId: string;
  readonly profileId: string;
  readonly nowIso: string;
}
