import { Injectable } from '@nestjs/common';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';
import {
  KNOWLEDGE_CHAT_PIPELINE_LIMITS,
  KNOWLEDGE_DRAFT_PARSING,
  KNOWLEDGE_RESPONSE_MODES,
  KNOWLEDGE_SAFETY_PATTERNS,
} from '../../domain/constants/knowledge-chat-pipeline.constant';
import {
  IKnowledgeEvidenceVerifierService,
  KnowledgeResponseMode,
  NumberedKnowledgeExcerpt,
  StructuredClaimItem,
  StructuredGenerationDraft,
  VerifiedDraftResult,
} from '../interfaces/knowledge-evidence-verifier.interface';

@Injectable()
export class KnowledgeEvidenceVerifierService implements IKnowledgeEvidenceVerifierService {
  filterEligiblePassages(
    passages: readonly RetrievedKnowledgePassage[],
    documents: readonly KnowledgeDocument[],
    allowedAudiences: readonly KnowledgeAudience[],
    allowedAccessGroups: readonly string[],
    expectedProfileId: string,
    now: Date,
  ): readonly RetrievedKnowledgePassage[] {
    const docMap = new Map<string, KnowledgeDocument>();
    for (const doc of documents) {
      docMap.set(doc.documentId, doc);
    }

    const seenChunks = new Set<string>();
    const eligible: RetrievedKnowledgePassage[] = [];

    for (const passage of passages) {
      if (seenChunks.has(passage.chunkId)) continue;
      if (passage.score < KNOWLEDGE_CHAT_PIPELINE_LIMITS.MIN_RELEVANCE_SCORE) continue;

      const doc = docMap.get(passage.documentId);
      if (!doc || !doc.isActiveForRetrieval) continue;

      const snap = doc.toSnapshot();
      if (snap.activeBuildId !== passage.buildId || snap.activeProfileId !== expectedProfileId) continue;
      if (!allowedAudiences.includes(snap.audience) || !allowedAccessGroups.includes(snap.requiredAccessGroup))
        continue;
      if (!this._isWithinEffectiveWindow(snap.effectiveFrom, snap.effectiveUntil, now)) continue;

      seenChunks.add(passage.chunkId);
      eligible.push(passage);
    }

    return eligible;
  }

  toNumberedExcerpts(passages: readonly RetrievedKnowledgePassage[]): readonly NumberedKnowledgeExcerpt[] {
    return passages.map((passage, index) => ({
      sourceId: `${KNOWLEDGE_DRAFT_PARSING.SOURCE_ID_PREFIX}${index + 1}`,
      passage: {
        ...passage,
        text: passage.text.slice(0, KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_PROMPT_EXCERPT_CHARS),
      },
    }));
  }

  verifyAndFormatDraft(rawText: string, excerpts: readonly NumberedKnowledgeExcerpt[]): VerifiedDraftResult | null {
    const draft = this._parseDraft(rawText);
    if (!draft) return null;

    if (draft.mode === KNOWLEDGE_RESPONSE_MODES.CONVERSATIONAL || draft.mode === KNOWLEDGE_RESPONSE_MODES.UNANSWERED) {
      if (typeof draft.reply !== 'string') return null;
      const cleanedReply = this._sanitizeClaimText(draft.reply);
      if (!cleanedReply) return null;
      return { answer: cleanedReply, usedDocumentIds: [] };
    }

    if (!draft.claims || draft.claims.length === 0) return null;

    const excerptById = new Map<string, RetrievedKnowledgePassage>();
    for (const item of excerpts) {
      excerptById.set(item.sourceId, item.passage);
    }

    const verifiedSentences: string[] = [];
    const usedDocIds = new Set<string>();

    for (const item of draft.claims) {
      const normalizedSourceIds = item.sourceIds.map((id) => this._normalizeSourceId(id));
      if (normalizedSourceIds.length === 0) continue;
      const allValidSources = normalizedSourceIds.every((id) => excerptById.has(id));
      if (!allValidSources) continue;

      const cleaned = this._sanitizeClaimText(item.claim);
      if (!cleaned) continue;

      verifiedSentences.push(cleaned);
      for (const sourceId of normalizedSourceIds) {
        const passage = excerptById.get(sourceId);
        if (passage) usedDocIds.add(passage.documentId);
      }
    }

    if (verifiedSentences.length === 0) return null;

    return {
      answer: verifiedSentences.join(' '),
      usedDocumentIds: [...usedDocIds],
    };
  }

  private _isWithinEffectiveWindow(effectiveFrom: string | null, effectiveUntil: string | null, now: Date): boolean {
    if (effectiveFrom) {
      const fromDate = new Date(effectiveFrom);
      if (Number.isFinite(fromDate.getTime()) && now < fromDate) return false;
    }
    if (effectiveUntil) {
      const untilDate = new Date(effectiveUntil);
      if (Number.isFinite(untilDate.getTime()) && now > untilDate) return false;
    }
    return true;
  }

  private _parseDraft(rawText: string): StructuredGenerationDraft | null {
    const withoutThink = rawText.replace(KNOWLEDGE_DRAFT_PARSING.THINK_TAG_MARKER, '').trim();
    const fenceStripped = withoutThink
      .replace(KNOWLEDGE_DRAFT_PARSING.CODE_FENCE_OPEN_MARKER, '')
      .replace(KNOWLEDGE_DRAFT_PARSING.CODE_FENCE_CLOSE_MARKER, '')
      .trim();
    const startIdx = fenceStripped.indexOf(KNOWLEDGE_DRAFT_PARSING.OPEN_BRACE);
    const endIdx = fenceStripped.lastIndexOf(KNOWLEDGE_DRAFT_PARSING.CLOSE_BRACE);
    const jsonText = startIdx >= 0 && endIdx > startIdx ? fenceStripped.slice(startIdx, endIdx + 1) : fenceStripped;

    try {
      const parsed: unknown = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') return null;

      const obj = parsed as Record<string, unknown>;
      const mode = this._parseMode(obj.mode);
      const reply = typeof obj.reply === 'string' ? obj.reply : undefined;

      const claims: StructuredClaimItem[] = [];
      if (Array.isArray(obj.claims)) {
        for (const entry of obj.claims) {
          if (!entry || typeof entry !== 'object') continue;
          const record = entry as Record<string, unknown>;
          if (typeof record.claim !== 'string' || !Array.isArray(record.sourceIds)) continue;
          const sourceIds = record.sourceIds
            .filter((id): id is string | number => typeof id === 'string' || typeof id === 'number')
            .map((id) => String(id));
          claims.push({ claim: record.claim, sourceIds });
        }
      }

      if (!mode && claims.length === 0) return null;
      return { mode, reply, claims };
    } catch {
      return null;
    }
  }

  private _parseMode(rawMode: unknown): KnowledgeResponseMode | undefined {
    if (
      rawMode === KNOWLEDGE_RESPONSE_MODES.CONVERSATIONAL ||
      rawMode === KNOWLEDGE_RESPONSE_MODES.GROUNDED ||
      rawMode === KNOWLEDGE_RESPONSE_MODES.UNANSWERED
    ) {
      return rawMode;
    }
    return undefined;
  }

  private _normalizeSourceId(rawId: string): string {
    const trimmed = rawId.trim();
    const match = KNOWLEDGE_DRAFT_PARSING.SOURCE_ID_PATTERN.exec(trimmed);
    if (!match) return trimmed;
    return `${KNOWLEDGE_DRAFT_PARSING.SOURCE_ID_PREFIX}${match[1]}`;
  }

  private _sanitizeClaimText(rawClaim: string): string | null {
    if (typeof rawClaim !== 'string') return null;
    const stripped = rawClaim.replace(KNOWLEDGE_SAFETY_PATTERNS.CITATION_TAG_MARKER, '').replace(/\s+/g, ' ').trim();
    if (!stripped) return null;
    if (KNOWLEDGE_SAFETY_PATTERNS.HTML_TAG_MARKER.test(stripped)) return null;
    if (KNOWLEDGE_SAFETY_PATTERNS.SENSITIVE_DATA.some((pattern) => pattern.test(stripped))) return null;
    return stripped;
  }
}
