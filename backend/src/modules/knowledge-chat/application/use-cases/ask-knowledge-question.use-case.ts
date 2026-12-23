import { Inject, Injectable, Logger } from '@nestjs/common';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  KNOWLEDGE_ADMIN_ACCESS_GROUPS,
  KNOWLEDGE_MEMBER_ACCESS_GROUP,
} from '../../domain/constants/knowledge-access-groups.constant';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { KnowledgeNavigationLink, RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';
import {
  KNOWLEDGE_CHAT_FIXED_MESSAGES,
  KNOWLEDGE_CHAT_PIPELINE_LIMITS,
  KNOWLEDGE_CHAT_PROMPT,
  KNOWLEDGE_MIXED_QUESTION_INDICATORS,
  KNOWLEDGE_NAVIGATION_RULES,
  KNOWLEDGE_SAFETY_PATTERNS,
  KNOWLEDGE_SMALL_TALK_RULES,
} from '../../domain/constants/knowledge-chat-pipeline.constant';
import { KnowledgeAskResponseDto } from '../dtos/knowledge-ask.dto';
import {
  AskKnowledgeQuestionCommand,
  IAskKnowledgeQuestionUseCase,
  KnowledgeChatHistoryTurn,
} from '../interfaces/ask-knowledge-question.use-case.interface';
import {
  IKnowledgeChatRuntimeConfigPort,
  KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT,
} from '../interfaces/knowledge-chat-runtime-config.interface';
import { IKnowledgeEmbeddingPort, KNOWLEDGE_EMBEDDING_PORT } from '../interfaces/knowledge-embedding.interface';
import {
  IKnowledgeEvidenceVerifierService,
  KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE,
  NumberedKnowledgeExcerpt,
} from '../interfaces/knowledge-evidence-verifier.interface';
import { IKnowledgeGenerationPort, KNOWLEDGE_GENERATION_PORT } from '../interfaces/knowledge-generation.interface';
import { IKnowledgeRateLimitPort, KNOWLEDGE_RATE_LIMIT_PORT } from '../interfaces/knowledge-rate-limit.interface';
import { IKnowledgeRerankerPort, KNOWLEDGE_RERANKER_PORT } from '../interfaces/knowledge-reranker.interface';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import { IKnowledgeVectorStorePort, KNOWLEDGE_VECTOR_STORE_PORT } from '../interfaces/knowledge-vector-store.interface';
import { KnowledgeAskMapper } from '../mappers/knowledge-ask.mapper';

@Injectable()
export class AskKnowledgeQuestionUseCase implements IAskKnowledgeQuestionUseCase {
  private readonly _logger = new Logger(AskKnowledgeQuestionUseCase.name);

  constructor(
    @Inject(KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT) private readonly _runtimeConfig: IKnowledgeChatRuntimeConfigPort,
    @Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort,
    @Inject(KNOWLEDGE_EMBEDDING_PORT) private readonly _embedding: IKnowledgeEmbeddingPort,
    @Inject(KNOWLEDGE_VECTOR_STORE_PORT) private readonly _vectorStore: IKnowledgeVectorStorePort,
    @Inject(KNOWLEDGE_RERANKER_PORT) private readonly _reranker: IKnowledgeRerankerPort,
    @Inject(KNOWLEDGE_GENERATION_PORT) private readonly _generation: IKnowledgeGenerationPort,
    @Inject(KNOWLEDGE_RATE_LIMIT_PORT) private readonly _rateLimit: IKnowledgeRateLimitPort,
    @Inject(KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE) private readonly _verifier: IKnowledgeEvidenceVerifierService,
  ) {}

  async execute(command: AskKnowledgeQuestionCommand): Promise<KnowledgeAskResponseDto> {
    const cleanQuestion = this._stripControlChars(command.question).trim();
    if (!cleanQuestion) {
      return KnowledgeAskMapper.toResponseDto(
        command.requestId,
        'clarify',
        KNOWLEDGE_CHAT_FIXED_MESSAGES.CLARIFY_SENSITIVE,
      );
    }

    if (KNOWLEDGE_SAFETY_PATTERNS.PROMPT_INJECTION.some((pattern) => pattern.test(cleanQuestion))) {
      return KnowledgeAskMapper.toResponseDto(command.requestId, 'blocked', KNOWLEDGE_CHAT_FIXED_MESSAGES.BLOCKED);
    }
    if (KNOWLEDGE_SAFETY_PATTERNS.SENSITIVE_DATA.some((pattern) => pattern.test(cleanQuestion))) {
      return KnowledgeAskMapper.toResponseDto(
        command.requestId,
        'clarify',
        KNOWLEDGE_CHAT_FIXED_MESSAGES.CLARIFY_SENSITIVE,
      );
    }

    const smallTalkReply = this._matchSmallTalk(cleanQuestion);
    if (smallTalkReply) {
      return KnowledgeAskMapper.toResponseDto(command.requestId, 'answered', smallTalkReply);
    }

    const { allowedAudiences, allowedGroups } = this._resolveScope(command);
    const navMatch = this._matchNavigation(cleanQuestion, command);
    if (navMatch && !this._isMixedKnowledgeQuestion(cleanQuestion)) {
      return KnowledgeAskMapper.toResponseDto(command.requestId, 'navigate', navMatch.answer, [
        { target: navMatch.target, label: navMatch.label },
      ]);
    }

    const settings = this._runtimeConfig.getSettings();
    const isEnabled = command.principalType === 'admin' ? settings.adminChatEnabled : settings.memberChatEnabled;
    const fallbackNav: readonly KnowledgeNavigationLink[] = navMatch
      ? [{ target: navMatch.target, label: navMatch.label }]
      : [];

    if (!isEnabled) {
      return KnowledgeAskMapper.toResponseDto(
        command.requestId,
        navMatch ? 'navigate' : 'insufficient_evidence',
        navMatch ? navMatch.answer : KNOWLEDGE_CHAT_FIXED_MESSAGES.FEATURE_DISABLED,
        fallbackNav,
      );
    }

    const principalKey = `${command.principalType}:${command.principalId}`;
    const releaseSlot = await this._rateLimit.acquireSessionSlot(principalKey, settings.maxConcurrentPerSession);

    try {
      await this._rateLimit.reserveProviderQuota(
        'embedding',
        settings.embeddingQuota.requestsPerMinute,
        settings.embeddingQuota.requestsPerDay,
      );
      const history = this._sanitizeHistory(command.history);
      const queryText = this._buildRetrievalQuery(cleanQuestion, command.topic, history);
      const queryVector = await this._embedding.embedQuery(queryText, command.signal);
      const profile = this._embedding.getActiveProfile();

      const { documents } = await this._storage.readCatalog();
      const candidates = await this._retrieveCandidates(
        queryVector,
        queryText,
        documents,
        allowedAudiences,
        allowedGroups,
        profile.profileId,
        settings.retrievalCandidateLimit,
        command.signal,
      );

      const reranked = await this._reranker.rerank(
        cleanQuestion,
        candidates,
        settings.maxRetrievedChunks,
        command.signal,
      );
      const eligible = this._verifier.filterEligiblePassages(
        reranked,
        documents,
        allowedAudiences,
        allowedGroups,
        profile.profileId,
        new Date(),
      );

      if (eligible.length === 0) {
        this._logger.warn(
          `No eligible RAG passages (requestId=${command.requestId}, candidates=${candidates.length}, reranked=${reranked.length}, audiences=${allowedAudiences.join(',')})`,
        );
        return KnowledgeAskMapper.toResponseDto(
          command.requestId,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
        );
      }

      const excerpts = this._verifier.toNumberedExcerpts(eligible);
      await this._rateLimit.reserveProviderQuota(
        'generation',
        settings.generationQuota.requestsPerMinute,
        settings.generationQuota.requestsPerDay,
      );

      const generated = await this._generation.generateAnswer({
        systemPrompt: KNOWLEDGE_CHAT_PROMPT.SYSTEM_INSTRUCTION,
        userPrompt: this._buildUserPrompt(cleanQuestion, excerpts, history),
        maxOutputTokens: settings.maxOutputTokens,
        signal: command.signal,
      });

      const verified = this._verifier.verifyAndFormatDraft(generated.rawText, excerpts);
      if (!verified) {
        this._logger.warn(
          `RAG draft failed verification (requestId=${command.requestId}, model=${generated.model}, eligible=${eligible.length})`,
        );
        return KnowledgeAskMapper.toResponseDto(
          command.requestId,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
        );
      }

      const stillValid = await this._recheckUsedDocumentsActive(
        verified.usedDocumentIds,
        allowedAudiences,
        allowedGroups,
      );
      if (!stillValid) {
        return KnowledgeAskMapper.toResponseDto(
          command.requestId,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
        );
      }

      return KnowledgeAskMapper.toResponseDto(command.requestId, 'answered', verified.answer, fallbackNav);
    } finally {
      await releaseSlot();
    }
  }

  private _resolveScope(command: AskKnowledgeQuestionCommand): {
    allowedAudiences: readonly KnowledgeAudience[];
    allowedGroups: readonly string[];
  } {
    if (command.principalType === 'member') {
      return { allowedAudiences: ['member'], allowedGroups: [KNOWLEDGE_MEMBER_ACCESS_GROUP] };
    }

    const perms = new Set<AdminPermission>(command.adminPermissions ?? []);
    const isSuperAdmin = command.adminRole === AdminRole.SUPER_ADMIN;
    const adminGroups = KNOWLEDGE_ADMIN_ACCESS_GROUPS.filter(
      (rule) => isSuperAdmin || rule.requiredPermissions.every((perm) => perms.has(perm)),
    ).map((rule) => rule.groupId);

    return {
      allowedAudiences: adminGroups.length > 0 ? ['member', 'admin'] : ['member'],
      allowedGroups: [KNOWLEDGE_MEMBER_ACCESS_GROUP, ...adminGroups],
    };
  }

  private _matchNavigation(question: string, command: AskKnowledgeQuestionCommand) {
    const normalized = question.toLowerCase();
    const perms = new Set<AdminPermission>(command.adminPermissions ?? []);
    const isSuperAdmin = command.adminRole === AdminRole.SUPER_ADMIN;

    return KNOWLEDGE_NAVIGATION_RULES.find((rule) => {
      if (rule.adminOnly && command.principalType !== 'admin') return false;
      if (rule.requiredAdminPermission && !isSuperAdmin && !perms.has(rule.requiredAdminPermission)) return false;
      return rule.keywords.some((kw) => normalized.includes(kw));
    });
  }

  private _isMixedKnowledgeQuestion(question: string): boolean {
    const normalized = question.toLowerCase();
    return KNOWLEDGE_MIXED_QUESTION_INDICATORS.some((indicator) => normalized.includes(indicator));
  }

  private async _retrieveCandidates(
    queryVector: readonly number[],
    queryText: string,
    documents: readonly KnowledgeDocument[],
    allowedAudiences: readonly KnowledgeAudience[],
    allowedGroups: readonly string[],
    profileId: string,
    limit: number,
    signal?: AbortSignal,
  ): Promise<readonly RetrievedKnowledgePassage[]> {
    const results: RetrievedKnowledgePassage[] = [];
    for (const audience of allowedAudiences) {
      const activeBuildIds = documents
        .filter((doc) => {
          if (!doc.isActiveForRetrieval) return false;
          const snap = doc.toSnapshot();
          return (
            snap.audience === audience &&
            snap.activeProfileId === profileId &&
            allowedGroups.includes(snap.requiredAccessGroup)
          );
        })
        .map((doc) => doc.toSnapshot().activeBuildId)
        .filter((id): id is string => id !== null);

      if (activeBuildIds.length === 0) continue;

      const hits = await this._vectorStore.searchChunks(
        queryVector,
        { audience, allowedAccessGroups: allowedGroups, activeBuildIds, profileId, limit, queryText },
        signal,
      );
      results.push(...hits);
    }
    return results;
  }

  private _matchSmallTalk(question: string): string | null {
    const matched = KNOWLEDGE_SMALL_TALK_RULES.find((rule) => rule.pattern.test(question));
    return matched ? matched.answer : null;
  }

  private _sanitizeHistory(history?: readonly KnowledgeChatHistoryTurn[]): readonly KnowledgeChatHistoryTurn[] {
    if (!history || history.length === 0) return [];
    return history
      .slice(-KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_HISTORY_TURNS)
      .map((turn) => ({
        role: turn.role,
        text: this._stripControlChars(turn.text)
          .slice(0, KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_HISTORY_MESSAGE_CHARS)
          .trim(),
      }))
      .filter(
        (turn) =>
          turn.text.length > 0 &&
          !KNOWLEDGE_SAFETY_PATTERNS.PROMPT_INJECTION.some((pattern) => pattern.test(turn.text)) &&
          !KNOWLEDGE_SAFETY_PATTERNS.SENSITIVE_DATA.some((pattern) => pattern.test(turn.text)),
      );
  }

  private _buildRetrievalQuery(
    cleanQuestion: string,
    topic: string | undefined,
    history: readonly KnowledgeChatHistoryTurn[],
  ): string {
    const base = topic ? `${topic}: ${cleanQuestion}` : cleanQuestion;
    const isShortFollowUp =
      cleanQuestion.split(/\s+/).length <= KNOWLEDGE_CHAT_PIPELINE_LIMITS.SHORT_FOLLOW_UP_MAX_WORDS;
    if (!isShortFollowUp || history.length === 0) return base;
    const lastUserTurn = [...history].reverse().find((turn) => turn.role === 'user');
    return lastUserTurn ? `${lastUserTurn.text} — ${base}` : base;
  }

  private _buildUserPrompt(
    question: string,
    excerpts: readonly NumberedKnowledgeExcerpt[],
    history: readonly KnowledgeChatHistoryTurn[],
  ): string {
    const formattedExcerpts = excerpts
      .map((item) => `[${item.sourceId}] (untrusted excerpt): ${item.passage.text}`)
      .join('\n\n');
    const historyBlock =
      history.length > 0
        ? `Recent Conversation (untrusted context):\n${history.map((t) => `${t.role}: ${t.text}`).join('\n')}\n\n`
        : '';
    return `${historyBlock}Question: ${question}\n\nExcerpts:\n${formattedExcerpts}`;
  }

  private _stripControlChars(value: string): string {
    return Array.from(value)
      .filter((char) => {
        const code = char.charCodeAt(0);
        return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127);
      })
      .join('');
  }

  private async _recheckUsedDocumentsActive(
    usedDocumentIds: readonly string[],
    allowedAudiences: readonly KnowledgeAudience[],
    allowedGroups: readonly string[],
  ): Promise<boolean> {
    const { documents } = await this._storage.readCatalog();
    return usedDocumentIds.every((docId) => {
      const doc = documents.find((item) => item.documentId === docId);
      if (!doc || !doc.isActiveForRetrieval) return false;
      const snap = doc.toSnapshot();
      return allowedAudiences.includes(snap.audience) && allowedGroups.includes(snap.requiredAccessGroup);
    });
  }
}
