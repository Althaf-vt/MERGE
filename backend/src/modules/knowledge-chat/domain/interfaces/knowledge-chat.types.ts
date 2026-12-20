import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KNOWLEDGE_NAVIGATION_TARGETS } from '../constants/knowledge-chat.constant';
import { KnowledgeAudience } from './knowledge-catalog.types';

export type KnowledgeNavigationTarget =
  (typeof KNOWLEDGE_NAVIGATION_TARGETS)[keyof typeof KNOWLEDGE_NAVIGATION_TARGETS];

export type KnowledgeChatOutcome = 'answered' | 'navigate' | 'clarify' | 'insufficient_evidence' | 'blocked';

export interface KnowledgeAccessGroupRule {
  readonly groupId: string;
  readonly audience: KnowledgeAudience;
  readonly requiredPermissions: readonly AdminPermission[];
}

export interface KnowledgeCitation {
  readonly id: string;
  readonly title: string;
  readonly revision: number;
  readonly section: string | null;
  readonly page: number | null;
}

export interface KnowledgeNavigationLink {
  readonly target: KnowledgeNavigationTarget;
  readonly label: string;
}

export interface RetrievedKnowledgePassage {
  readonly chunkId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly buildId: string;
  readonly profileId: string;
  readonly audience: KnowledgeAudience;
  readonly accessGroup: string;
  readonly text: string;
  readonly score: number;
  readonly title: string;
  readonly section: string | null;
  readonly page: number | null;
  readonly effectiveFrom: string | null;
  readonly effectiveUntil: string | null;
}

export interface KnowledgeAskResult {
  readonly requestId: string;
  readonly outcome: KnowledgeChatOutcome;
  readonly answer: string;
  readonly citations: readonly KnowledgeCitation[];
  readonly navigation: readonly KnowledgeNavigationLink[];
}
