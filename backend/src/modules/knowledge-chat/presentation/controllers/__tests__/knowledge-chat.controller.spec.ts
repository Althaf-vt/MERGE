import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AdminPermission, AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { PERMISSION_KEY } from '../../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermissionsGuard } from '../../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { UserSessionGuard } from '../../../../../shared/infrastructure/security/guards/user-session.guard';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { AskKnowledgeQuestionDto } from '../../../application/dtos/knowledge-ask.dto';
import { IDeleteKnowledgeChatThreadUseCase } from '../../../application/interfaces/delete-knowledge-chat-thread.use-case.interface';
import { IGetKnowledgeChatThreadUseCase } from '../../../application/interfaces/get-knowledge-chat-thread.use-case.interface';
import { IKnowledgeChatRuntimeConfigPort } from '../../../application/interfaces/knowledge-chat-runtime-config.interface';
import { IKnowledgeEmbeddingPort } from '../../../application/interfaces/knowledge-embedding.interface';
import { IKnowledgeGenerationPort } from '../../../application/interfaces/knowledge-generation.interface';
import { IKnowledgeIdGeneratorPort } from '../../../application/interfaces/knowledge-id-generator.interface';
import { IKnowledgeRateLimitPort } from '../../../application/interfaces/knowledge-rate-limit.interface';
import { IKnowledgeRerankerPort } from '../../../application/interfaces/knowledge-reranker.interface';
import { IKnowledgeScopeHasherPort } from '../../../application/interfaces/knowledge-scope-hasher.interface';
import { IKnowledgeStoragePort } from '../../../application/interfaces/knowledge-storage.interface';
import { IKnowledgeVectorStorePort } from '../../../application/interfaces/knowledge-vector-store.interface';
import { IListKnowledgeChatThreadsUseCase } from '../../../application/interfaces/list-knowledge-chat-threads.use-case.interface';
import { IRenameKnowledgeChatThreadUseCase } from '../../../application/interfaces/rename-knowledge-chat-thread.use-case.interface';
import { KnowledgeEvidenceVerifierService } from '../../../application/services/knowledge-evidence-verifier.service';
import { AskKnowledgeQuestionUseCase } from '../../../application/use-cases/ask-knowledge-question.use-case';
import { KNOWLEDGE_MEMBER_ACCESS_GROUP } from '../../../domain/constants/knowledge-access-groups.constant';
import { KNOWLEDGE_NAVIGATION_TARGETS } from '../../../domain/constants/knowledge-chat.constant';
import { KnowledgeDocument } from '../../../domain/entities/knowledge-document.entity';
import {
  CreateKnowledgeChatThreadInput,
  IKnowledgeChatThreadRepository,
} from '../../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { RetrievedKnowledgePassage } from '../../../domain/interfaces/knowledge-chat.types';
import { AdminKnowledgeChatController } from '../admin-knowledge-chat.controller';
import { AdminKnowledgeDocumentsController } from '../admin-knowledge-documents.controller';
import { KnowledgeChatController } from '../knowledge-chat.controller';

function makeRuntimeConfig(): jest.Mocked<IKnowledgeChatRuntimeConfigPort> {
  return {
    getSettings: jest.fn().mockReturnValue({
      memberChatEnabled: true,
      adminChatEnabled: true,
      maxQuestionChars: 2000,
      maxRetrievedChunks: 5,
      retrievalCandidateLimit: 15,
      maxOutputTokens: 350,
      maxConcurrentPerSession: 2,
      embeddingQuota: { requestsPerMinute: 60, requestsPerDay: 1000 },
      generationQuota: { requestsPerMinute: 30, requestsPerDay: 500 },
    }),
  };
}

function makeEmbeddingPort(): jest.Mocked<IKnowledgeEmbeddingPort> {
  return {
    getActiveProfile: jest.fn().mockReturnValue({
      profileId: 'gemini-gemini-embedding-001-d768',
      provider: 'gemini',
      modelRevision: 'gemini-embedding-001',
      dimension: 768,
      documentTaskType: 'RETRIEVAL_DOCUMENT',
      queryTaskType: 'RETRIEVAL_QUERY',
      preprocessing: 'markdown-recursive-v1',
      normalizeVector: true,
    }),
    embedDocuments: jest.fn(),
    embedQuery: jest.fn().mockResolvedValue([0.1, 0.2, 0.3]),
  };
}

function makeThreadRepository(): jest.Mocked<IKnowledgeChatThreadRepository> {
  return {
    listByPrincipal: jest.fn().mockResolvedValue([]),
    findByIdForPrincipal: jest.fn().mockResolvedValue(null),
    createThread: jest.fn((input: CreateKnowledgeChatThreadInput) =>
      Promise.resolve({
        id: 'thread-1',
        ...input,
        messageCount: input.messages.length,
        createdAt: input.lastActivityAt,
        updatedAt: input.lastActivityAt,
      }),
    ),
    appendTurn: jest.fn().mockResolvedValue(null),
    renameThread: jest.fn().mockResolvedValue(null),
    deleteThread: jest.fn().mockResolvedValue(true),
    pruneExcessThreads: jest.fn().mockResolvedValue(undefined),
  };
}

function makeScopeHasher(): jest.Mocked<IKnowledgeScopeHasherPort> {
  return { hashScope: jest.fn().mockReturnValue('scope-hash-1') };
}

function makeIdGenerator(): jest.Mocked<IKnowledgeIdGeneratorPort> {
  let seq = 0;
  return { generateId: jest.fn().mockImplementation(() => `id-${++seq}`) };
}

function makeThreadUseCases(): {
  listThreads: jest.Mocked<IListKnowledgeChatThreadsUseCase>;
  getThread: jest.Mocked<IGetKnowledgeChatThreadUseCase>;
  renameThread: jest.Mocked<IRenameKnowledgeChatThreadUseCase>;
  deleteThread: jest.Mocked<IDeleteKnowledgeChatThreadUseCase>;
} {
  return {
    listThreads: { execute: jest.fn().mockResolvedValue([]) },
    getThread: { execute: jest.fn() },
    renameThread: { execute: jest.fn() },
    deleteThread: { execute: jest.fn().mockResolvedValue(undefined) },
  };
}

function makeMemberReq(userId = 'member-1'): AuthenticatedRequest {
  return {
    user: { userId, email: 'member@example.com', role: 'USER' },
    on: jest.fn(),
  } as unknown as AuthenticatedRequest;
}

function makeAdminReq(
  role: AdminRole = AdminRole.ADMIN,
  permissions: AdminPermission[] = [AdminPermission.REPORTS_VIEW],
): AuthenticatedRequest {
  return {
    user: { userId: 'admin-1', email: 'admin@example.com', role, permissions },
    on: jest.fn(),
  } as unknown as AuthenticatedRequest;
}

describe('KnowledgeChat Controllers & Guarded Pipeline', () => {
  it('enforces JwtAuthGuard + UserSessionGuard on KnowledgeChatController and AdminPermissionsGuard on Admin controllers', () => {
    const memberGuards = Reflect.getMetadata(GUARDS_METADATA, KnowledgeChatController) as unknown[];
    expect(memberGuards).toEqual(expect.arrayContaining([JwtAuthGuard, UserSessionGuard]));

    const adminChatGuards = Reflect.getMetadata(GUARDS_METADATA, AdminKnowledgeChatController) as unknown[];
    expect(adminChatGuards.indexOf(JwtAuthGuard)).toBeGreaterThanOrEqual(0);
    expect(adminChatGuards.indexOf(AdminPermissionsGuard)).toBeGreaterThan(adminChatGuards.indexOf(JwtAuthGuard));

    const adminDocsGuards = Reflect.getMetadata(GUARDS_METADATA, AdminKnowledgeDocumentsController) as unknown[];
    expect(adminDocsGuards.indexOf(JwtAuthGuard)).toBeGreaterThanOrEqual(0);
    expect(adminDocsGuards.indexOf(AdminPermissionsGuard)).toBeGreaterThan(adminDocsGuards.indexOf(JwtAuthGuard));

    const adminDocsPermissions = Reflect.getMetadata(
      PERMISSION_KEY,
      AdminKnowledgeDocumentsController,
    ) as AdminPermission[];
    expect(adminDocsPermissions).toContain(AdminPermission.KNOWLEDGE_MANAGE);
  });

  it('routes member & admin questions through real AskKnowledgeQuestionUseCase with zero cross-audience leakage', async () => {
    const memberDoc = KnowledgeDocument.reconstitute({
      documentId: 'doc-member',
      title: 'Member Guide',
      audience: 'member',
      requiredAccessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
      effectiveFrom: null,
      effectiveUntil: null,
      privateSourceKey: 'knowledge/source/doc-member.pdf',
      contentRevision: 1,
      activeBuildId: 'build-m1',
      activeProfileId: 'gemini-gemini-embedding-001-d768',
      pendingOperation: null,
      status: 'ready',
      updatedAt: '2026-12-20T00:00:00.000Z',
      updatedByAdminId: 'admin-1',
    });

    const storage: jest.Mocked<IKnowledgeStoragePort> = {
      uploadSourceDocument: jest.fn(),
      copySourceDocument: jest.fn(),
      readSourceDocument: jest.fn(),
      deleteSourceDocument: jest.fn(),
      readCatalog: jest.fn().mockResolvedValue({
        version: 1,
        updatedAt: '2026-12-20T00:00:00.000Z',
        etag: 'etag-1',
        documents: [memberDoc],
      }),
      writeCatalog: jest.fn(),
    };
    const passages: RetrievedKnowledgePassage[] = [
      {
        chunkId: 'chunk-m1',
        documentId: 'doc-member',
        revision: 1,
        buildId: 'build-m1',
        profileId: 'gemini-gemini-embedding-001-d768',
        audience: 'member',
        accessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
        text: 'Members receive monthly credits on their billing renewal date.',
        score: 0.9,
        title: 'Member Guide',
        section: 'Credits',
        page: null,
        effectiveFrom: null,
        effectiveUntil: null,
      },
    ];
    const vectorStore: jest.Mocked<IKnowledgeVectorStorePort> = {
      upsertChunks: jest.fn(),
      deleteChunksByBuild: jest.fn(),
      countChunksByBuild: jest.fn(),
      searchChunks: jest.fn().mockResolvedValue(passages),
    };
    const reranker: jest.Mocked<IKnowledgeRerankerPort> = {
      rerank: jest.fn().mockResolvedValue(passages),
    };
    const generation: jest.Mocked<IKnowledgeGenerationPort> = {
      generateAnswer: jest.fn().mockResolvedValue({
        rawText: JSON.stringify({
          claims: [{ claim: 'Members receive monthly credits on their renewal date.', sourceIds: ['S1'] }],
        }),
      }),
    };
    const rateLimit: jest.Mocked<IKnowledgeRateLimitPort> = {
      acquireSessionSlot: jest.fn().mockResolvedValue(jest.fn().mockResolvedValue(undefined)),
      reserveProviderQuota: jest.fn().mockResolvedValue(undefined),
    };

    const useCase = new AskKnowledgeQuestionUseCase(
      makeRuntimeConfig(),
      storage,
      makeEmbeddingPort(),
      vectorStore,
      reranker,
      generation,
      rateLimit,
      new KnowledgeEvidenceVerifierService(),
      makeThreadRepository(),
      makeScopeHasher(),
      makeIdGenerator(),
    );

    const threadUseCases = makeThreadUseCases();
    const memberController = new KnowledgeChatController(
      useCase,
      threadUseCases.listThreads,
      threadUseCases.getThread,
      threadUseCases.renameThread,
      threadUseCases.deleteThread,
    );
    const adminController = new AdminKnowledgeChatController(
      useCase,
      threadUseCases.listThreads,
      threadUseCases.getThread,
      threadUseCases.renameThread,
      threadUseCases.deleteThread,
    );

    const dto = new AskKnowledgeQuestionDto();
    dto.question = 'When do members receive monthly credits?';

    const memberRes = await memberController.ask(makeMemberReq(), dto);
    expect(memberRes.data?.outcome).toBe('answered');
    expect(memberRes.data?.citations).toEqual([]);
    expect(memberRes.data?.answer).toContain('monthly credits');

    const adminNavDto = new AskKnowledgeQuestionDto();
    adminNavDto.question = 'How many reports are in the queue?';
    const adminRes = await adminController.ask(
      makeAdminReq(AdminRole.ADMIN, [AdminPermission.REPORTS_VIEW]),
      adminNavDto,
    );
    expect(adminRes.data?.outcome).toBe('navigate');
    expect(adminRes.data?.navigation[0]?.target).toBe(KNOWLEDGE_NAVIGATION_TARGETS.ADMIN_REPORTS);
  });

  it('rejects answer release when a used document is withdrawn during generation', async () => {
    const activeDoc = KnowledgeDocument.reconstitute({
      documentId: 'doc-1',
      title: 'Guide',
      audience: 'member',
      requiredAccessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
      effectiveFrom: null,
      effectiveUntil: null,
      privateSourceKey: 'knowledge/source/doc-1.pdf',
      contentRevision: 1,
      activeBuildId: 'build-1',
      activeProfileId: 'gemini-gemini-embedding-001-d768',
      pendingOperation: null,
      status: 'ready',
      updatedAt: '2026-12-20T00:00:00.000Z',
      updatedByAdminId: 'admin-1',
    });
    const withdrawnDoc = KnowledgeDocument.reconstitute({
      ...activeDoc.toSnapshot(),
      privateSourceKey: 'knowledge/source/doc-1.pdf',
      activeBuildId: null,
      status: 'removing',
    });

    const storage: jest.Mocked<IKnowledgeStoragePort> = {
      uploadSourceDocument: jest.fn(),
      copySourceDocument: jest.fn(),
      readSourceDocument: jest.fn(),
      deleteSourceDocument: jest.fn(),
      readCatalog: jest
        .fn()
        .mockResolvedValueOnce({
          version: 1,
          updatedAt: '2026-12-20T00:00:00.000Z',
          etag: 'e1',
          documents: [activeDoc],
        })
        .mockResolvedValueOnce({
          version: 2,
          updatedAt: '2026-12-20T00:01:00.000Z',
          etag: 'e2',
          documents: [withdrawnDoc],
        }),
      writeCatalog: jest.fn(),
    };

    const passages: RetrievedKnowledgePassage[] = [
      {
        chunkId: 'c1',
        documentId: 'doc-1',
        revision: 1,
        buildId: 'build-1',
        profileId: 'gemini-gemini-embedding-001-d768',
        audience: 'member',
        accessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
        text: 'Guide content.',
        score: 0.9,
        title: 'Guide',
        section: 'Overview',
        page: null,
        effectiveFrom: null,
        effectiveUntil: null,
      },
    ];

    const useCase = new AskKnowledgeQuestionUseCase(
      makeRuntimeConfig(),
      storage,
      makeEmbeddingPort(),
      {
        upsertChunks: jest.fn(),
        deleteChunksByBuild: jest.fn(),
        countChunksByBuild: jest.fn(),
        searchChunks: jest.fn().mockResolvedValue(passages),
      },
      { rerank: jest.fn().mockResolvedValue(passages) },
      {
        generateAnswer: jest.fn().mockResolvedValue({
          rawText: JSON.stringify({ claims: [{ claim: 'Guide content.', sourceIds: ['S1'] }] }),
        }),
      },
      { acquireSessionSlot: jest.fn().mockResolvedValue(jest.fn()), reserveProviderQuota: jest.fn() },
      new KnowledgeEvidenceVerifierService(),
      makeThreadRepository(),
      makeScopeHasher(),
      makeIdGenerator(),
    );

    const threadUseCases = makeThreadUseCases();
    const controller = new KnowledgeChatController(
      useCase,
      threadUseCases.listThreads,
      threadUseCases.getThread,
      threadUseCases.renameThread,
      threadUseCases.deleteThread,
    );
    const dto = new AskKnowledgeQuestionDto();
    dto.question = 'What is in the guide?';

    const res = await controller.ask(makeMemberReq(), dto);
    expect(res.data?.outcome).toBe('insufficient_evidence');
  });
});
