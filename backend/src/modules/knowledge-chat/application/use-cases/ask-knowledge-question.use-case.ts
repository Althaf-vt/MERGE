import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  KNOWLEDGE_CHAT_FIXED_MESSAGES,
  KNOWLEDGE_CHAT_PROMPT,
  KNOWLEDGE_SAFETY_PATTERNS,
} from '../../domain/constants/knowledge-chat-pipeline.constant';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { KnowledgeNavigationLink, RetrievedKnowledgePassage } from '../../domain/interfaces/knowledge-chat.types';
import { KnowledgeAskResponseDto } from '../dtos/knowledge-ask.dto';
import {
  AskKnowledgeQuestionCommand,
  IAskKnowledgeQuestionUseCase,
} from '../interfaces/ask-knowledge-question.use-case.interface';
import {
  IKnowledgeChatRuntimeConfigPort,
  KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT,
} from '../interfaces/knowledge-chat-runtime-config.interface';
import { IKnowledgeEmbeddingPort, KNOWLEDGE_EMBEDDING_PORT } from '../interfaces/knowledge-embedding.interface';
import {
  IKnowledgeEvidenceVerifierService,
  KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE,
} from '../interfaces/knowledge-evidence-verifier.interface';
import { IKnowledgeGenerationPort, KNOWLEDGE_GENERATION_PORT } from '../interfaces/knowledge-generation.interface';
import { IKnowledgeRateLimitPort, KNOWLEDGE_RATE_LIMIT_PORT } from '../interfaces/knowledge-rate-limit.interface';
import { IKnowledgeRerankerPort, KNOWLEDGE_RERANKER_PORT } from '../interfaces/knowledge-reranker.interface';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import { IKnowledgeVectorStorePort, KNOWLEDGE_VECTOR_STORE_PORT } from '../interfaces/knowledge-vector-store.interface';
import { KnowledgeAskMapper } from '../mappers/knowledge-ask.mapper';
import {
  buildKnowledgeRetrievalQuery,
  buildKnowledgeUserPrompt,
  isMixedKnowledgeQuestion,
  matchKnowledgeNavigation,
  matchKnowledgeSmallTalk,
  resolveKnowledgeScope,
  sanitizeKnowledgeHistory,
  stripControlChars,
} from './knowledge-ask-pipeline.helper';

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
    const cleanQuestion = stripControlChars(command.question).trim();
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

    const smallTalkReply = matchKnowledgeSmallTalk(cleanQuestion);
    if (smallTalkReply) {
      return KnowledgeAskMapper.toResponseDto(command.requestId, 'answered', smallTalkReply);
    }

    const { allowedAudiences, allowedGroups } = resolveKnowledgeScope(command);
    const navMatch = matchKnowledgeNavigation(cleanQuestion, command);
    if (navMatch && !isMixedKnowledgeQuestion(cleanQuestion)) {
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
      const history = sanitizeKnowledgeHistory(command.history);
      const queryText = buildKnowledgeRetrievalQuery(cleanQuestion, command.topic, history);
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
        userPrompt: buildKnowledgeUserPrompt(cleanQuestion, excerpts, history),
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
