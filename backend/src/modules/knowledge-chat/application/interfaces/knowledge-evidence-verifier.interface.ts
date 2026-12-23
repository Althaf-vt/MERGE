import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';

export const KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE = 'KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE';

export interface NumberedKnowledgeExcerpt {
  readonly sourceId: string;
  readonly passage: RetrievedKnowledgePassage;
}

export interface StructuredClaimItem {
  readonly claim: string;
  readonly sourceIds: readonly string[];
}

export type KnowledgeResponseMode = 'conversational' | 'grounded' | 'unanswered';

export interface StructuredGenerationDraft {
  readonly mode?: KnowledgeResponseMode;
  readonly reply?: string;
  readonly claims?: readonly StructuredClaimItem[];
}

export interface VerifiedDraftResult {
  readonly answer: string;
  readonly usedDocumentIds: readonly string[];
}

export interface IKnowledgeEvidenceVerifierService {
  filterEligiblePassages(
    passages: readonly RetrievedKnowledgePassage[],
    documents: readonly KnowledgeDocument[],
    allowedAudiences: readonly KnowledgeAudience[],
    allowedAccessGroups: readonly string[],
    expectedProfileId: string,
    now: Date,
  ): readonly RetrievedKnowledgePassage[];
  toNumberedExcerpts(passages: readonly RetrievedKnowledgePassage[]): readonly NumberedKnowledgeExcerpt[];
  verifyAndFormatDraft(rawText: string, excerpts: readonly NumberedKnowledgeExcerpt[]): VerifiedDraftResult | null;
}
