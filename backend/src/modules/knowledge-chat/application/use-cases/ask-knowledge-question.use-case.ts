import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  KNOWLEDGE_CHAT_FIXED_MESSAGES,
  KNOWLEDGE_CHAT_PROMPT,
  KNOWLEDGE_RATE_LIMIT_PROVIDERS,
  KNOWLEDGE_SAFETY_PATTERNS,
} from '../../domain/constants/knowledge-chat-pipeline.constant';
import {
  KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL,
  KNOWLEDGE_CHAT_PRINCIPAL_TYPES,
  KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES,
  KNOWLEDGE_CHAT_THREAD_PREVIEW_MAX_LENGTH,
  KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH,
  KNOWLEDGE_CHAT_THREAD_TRUNCATION_ELLIPSIS,
  KNOWLEDGE_CHAT_THREAD_TTL_MS,
} from '../../domain/constants/knowledge-chat-thread.constant';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import {
  IKnowledgeChatThreadRepository,
  KNOWLEDGE_CHAT_THREAD_REPOSITORY,
} from '../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { KnowledgeChatThreadMessage } from '../../domain/interfaces/knowledge-chat-thread.types';
import {
  KnowledgeChatOutcome,
  KnowledgeNavigationLink,
  RetrievedKnowledgePassage,
} from '../../domain/interfaces/knowledge-chat.types';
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
import { IKnowledgeIdGeneratorPort, KNOWLEDGE_ID_GENERATOR_PORT } from '../interfaces/knowledge-id-generator.interface';
import { IKnowledgeRateLimitPort, KNOWLEDGE_RATE_LIMIT_PORT } from '../interfaces/knowledge-rate-limit.interface';
import { IKnowledgeRerankerPort, KNOWLEDGE_RERANKER_PORT } from '../interfaces/knowledge-reranker.interface';
import { IKnowledgeScopeHasherPort, KNOWLEDGE_SCOPE_HASHER_PORT } from '../interfaces/knowledge-scope-hasher.interface';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import { IKnowledgeVectorStorePort, KNOWLEDGE_VECTOR_STORE_PORT } from '../interfaces/knowledge-vector-store.interface';
import { KnowledgeAskMapper } from '../mappers/knowledge-ask.mapper';
import {
  buildKnowledgeRetrievalQuery,
  buildKnowledgeUserPrompt,
  isMixedKnowledgeQuestion,
  matchKnowledgeNavigation,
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
    @Inject(KNOWLEDGE_CHAT_THREAD_REPOSITORY) private readonly _threadRepository: IKnowledgeChatThreadRepository,
    @Inject(KNOWLEDGE_SCOPE_HASHER_PORT) private readonly _scopeHasher: IKnowledgeScopeHasherPort,
    @Inject(KNOWLEDGE_ID_GENERATOR_PORT) private readonly _idGenerator: IKnowledgeIdGeneratorPort,
  ) {}

  async execute(command: AskKnowledgeQuestionCommand): Promise<KnowledgeAskResponseDto> {
    const requestId = command.requestId ?? this._idGenerator.generateId();
    const cleanQuestion = stripControlChars(command.question).trim();
    if (!cleanQuestion) {
      return KnowledgeAskMapper.toResponseDto(requestId, 'clarify', KNOWLEDGE_CHAT_FIXED_MESSAGES.CLARIFY_SENSITIVE);
    }

    if (KNOWLEDGE_SAFETY_PATTERNS.PROMPT_INJECTION.some((pattern) => pattern.test(cleanQuestion))) {
      return KnowledgeAskMapper.toResponseDto(requestId, 'blocked', KNOWLEDGE_CHAT_FIXED_MESSAGES.BLOCKED);
    }
    if (KNOWLEDGE_SAFETY_PATTERNS.SENSITIVE_DATA.some((pattern) => pattern.test(cleanQuestion))) {
      return KnowledgeAskMapper.toResponseDto(requestId, 'clarify', KNOWLEDGE_CHAT_FIXED_MESSAGES.CLARIFY_SENSITIVE);
    }

    const { allowedAudiences, allowedGroups } = resolveKnowledgeScope(command);
    const navMatch = matchKnowledgeNavigation(cleanQuestion, command);
    if (navMatch && !isMixedKnowledgeQuestion(cleanQuestion)) {
      const navigation: readonly KnowledgeNavigationLink[] = [{ target: navMatch.target, label: navMatch.label }];
      const threadId = await this._persistTurn(command, cleanQuestion, 'navigate', navMatch.answer, navigation);
      return KnowledgeAskMapper.toResponseDto(requestId, 'navigate', navMatch.answer, navigation, threadId);
    }

    const settings = this._runtimeConfig.getSettings();
    const isEnabled =
      command.principalType === KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN
        ? settings.adminChatEnabled
        : settings.memberChatEnabled;
    const fallbackNav: readonly KnowledgeNavigationLink[] = navMatch
      ? [{ target: navMatch.target, label: navMatch.label }]
      : [];

    if (!isEnabled) {
      return KnowledgeAskMapper.toResponseDto(
        requestId,
        navMatch ? 'navigate' : 'insufficient_evidence',
        navMatch ? navMatch.answer : KNOWLEDGE_CHAT_FIXED_MESSAGES.FEATURE_DISABLED,
        fallbackNav,
      );
    }

    const principalKey = `${command.principalType}:${command.principalId}`;
    const releaseSlot = await this._rateLimit.acquireSessionSlot(principalKey, settings.maxConcurrentPerSession);

    try {
      await this._rateLimit.reserveProviderQuota(
        KNOWLEDGE_RATE_LIMIT_PROVIDERS.EMBEDDING,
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

      const excerpts = this._verifier.toNumberedExcerpts(eligible);
      await this._rateLimit.reserveProviderQuota(
        KNOWLEDGE_RATE_LIMIT_PROVIDERS.GENERATION,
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
          `RAG draft failed verification (requestId=${requestId}, model=${generated.model}, eligible=${eligible.length})`,
        );
        const threadId = await this._persistTurn(
          command,
          cleanQuestion,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
        );
        return KnowledgeAskMapper.toResponseDto(
          requestId,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
          threadId,
        );
      }

      const stillValid = await this._recheckUsedDocumentsActive(
        verified.usedDocumentIds,
        allowedAudiences,
        allowedGroups,
      );
      if (!stillValid) {
        const threadId = await this._persistTurn(
          command,
          cleanQuestion,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
        );
        return KnowledgeAskMapper.toResponseDto(
          requestId,
          'insufficient_evidence',
          KNOWLEDGE_CHAT_FIXED_MESSAGES.INSUFFICIENT_EVIDENCE,
          fallbackNav,
          threadId,
        );
      }

      const threadId = await this._persistTurn(command, cleanQuestion, 'answered', verified.answer, fallbackNav);
      return KnowledgeAskMapper.toResponseDto(requestId, 'answered', verified.answer, fallbackNav, threadId);
    } finally {
      await releaseSlot();
    }
  }

  private async _persistTurn(
    command: AskKnowledgeQuestionCommand,
    question: string,
    outcome: KnowledgeChatOutcome,
    answer: string,
    navigation: readonly KnowledgeNavigationLink[],
  ): Promise<string> {
    const scopeHash = this._scopeHasher.hashScope(command);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + KNOWLEDGE_CHAT_THREAD_TTL_MS);
    const messages: readonly KnowledgeChatThreadMessage[] = [
      {
        messageId: this._idGenerator.generateId(),
        role: KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES.USER,
        content: question,
        createdAt: now,
      },
      {
        messageId: this._idGenerator.generateId(),
        role: KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES.ASSISTANT,
        content: answer,
        outcome,
        citations: [],
        navigation,
        createdAt: now,
      },
    ];
    const lastMessagePreview = this._truncateText(answer, KNOWLEDGE_CHAT_THREAD_PREVIEW_MAX_LENGTH);

    if (command.threadId) {
      const updated = await this._threadRepository.appendTurn({
        threadId: command.threadId,
        principalType: command.principalType,
        principalId: command.principalId,
        scopeHash,
        lastMessagePreview,
        messages,
        lastActivityAt: now,
        expiresAt,
      });
      if (updated) {
        return updated.id;
      }
    }

    const title = this._truncateText(question, KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH);
    const created = await this._threadRepository.createThread({
      principalType: command.principalType,
      principalId: command.principalId,
      scopeHash,
      title,
      lastMessagePreview,
      messages,
      lastActivityAt: now,
      expiresAt,
    });
    await this._threadRepository.pruneExcessThreads(
      command.principalType,
      command.principalId,
      scopeHash,
      KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL,
    );
    return created.id;
  }

  private _truncateText(value: string, maxLength: number): string {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) {
      return normalized;
    }
    const sliceLength = Math.max(0, maxLength - KNOWLEDGE_CHAT_THREAD_TRUNCATION_ELLIPSIS.length);
    return `${normalized.slice(0, sliceLength).trimEnd()}${KNOWLEDGE_CHAT_THREAD_TRUNCATION_ELLIPSIS}`;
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
    if (usedDocumentIds.length === 0) return true;
    const { documents } = await this._storage.readCatalog();
    return usedDocumentIds.every((docId) => {
      const doc = documents.find((item) => item.documentId === docId);
      if (!doc || !doc.isActiveForRetrieval) return false;
      const snap = doc.toSnapshot();
      return allowedAudiences.includes(snap.audience) && allowedGroups.includes(snap.requiredAccessGroup);
    });
  }
}
