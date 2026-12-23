import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import {
  KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL,
  KNOWLEDGE_CHAT_THREAD_ERRORS,
  KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH,
} from '../../../domain/constants/knowledge-chat-thread.constant';
import { IKnowledgeChatThreadRepository } from '../../../domain/interfaces/knowledge-chat-thread-repository.interface';
import {
  KnowledgeChatThread,
  KnowledgeChatThreadSummary,
} from '../../../domain/interfaces/knowledge-chat-thread.types';
import { IKnowledgeScopeHasherPort } from '../../interfaces/knowledge-scope-hasher.interface';
import { DeleteKnowledgeChatThreadUseCase } from '../delete-knowledge-chat-thread.use-case';
import { GetKnowledgeChatThreadUseCase } from '../get-knowledge-chat-thread.use-case';
import { ListKnowledgeChatThreadsUseCase } from '../list-knowledge-chat-threads.use-case';
import { RenameKnowledgeChatThreadUseCase } from '../rename-knowledge-chat-thread.use-case';

describe('KnowledgeChat Thread Management Use Cases', () => {
  const now = new Date('2026-12-23T10:00:00.000Z');
  const expiresAt = new Date('2026-12-26T10:00:00.000Z');

  const sampleSummary: KnowledgeChatThreadSummary = {
    id: 'thread-1',
    title: 'Discovery Preferences',
    lastMessagePreview: 'You can update discovery preferences in your profile.',
    messageCount: 2,
    lastActivityAt: now,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  };

  const sampleThread: KnowledgeChatThread = {
    ...sampleSummary,
    principalType: 'member',
    principalId: 'user-1',
    scopeHash: 'scope-hash-1',
    messages: [
      {
        messageId: 'm1',
        role: 'user',
        content: 'How do I update discovery preferences?',
        createdAt: now,
      },
      {
        messageId: 'm2',
        role: 'assistant',
        content: 'You can update discovery preferences in your profile.',
        outcome: 'answered',
        citations: [],
        navigation: [],
        createdAt: now,
      },
    ],
  };

  function createRepo() {
    const listByPrincipal = jest.fn().mockResolvedValue([sampleSummary]);
    const findByIdForPrincipal = jest.fn().mockResolvedValue(sampleThread);
    const renameThread = jest.fn().mockResolvedValue({ ...sampleSummary, title: 'Renamed Thread' });
    const deleteThread = jest.fn().mockResolvedValue(true);
    const repo: jest.Mocked<IKnowledgeChatThreadRepository> = {
      listByPrincipal,
      findByIdForPrincipal,
      createThread: jest.fn(),
      appendTurn: jest.fn(),
      renameThread,
      deleteThread,
      pruneExcessThreads: jest.fn().mockResolvedValue(undefined),
    };
    return { repo, listByPrincipal, findByIdForPrincipal, renameThread, deleteThread };
  }

  function createHasher(): jest.Mocked<IKnowledgeScopeHasherPort> {
    return { hashScope: jest.fn().mockReturnValue('scope-hash-1') };
  }

  it('lists threads for principal and clamps limit to max threads per principal', async () => {
    const { repo, listByPrincipal } = createRepo();
    const hasher = createHasher();
    const useCase = new ListKnowledgeChatThreadsUseCase(repo, hasher);

    const result = await useCase.execute({
      principalType: 'member',
      principalId: 'user-1',
      limit: 999,
    });

    expect(listByPrincipal).toHaveBeenCalledWith(
      'member',
      'user-1',
      'scope-hash-1',
      KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL,
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.lastActivityAt).toBe(now.toISOString());
  });

  it('gets a thread detail or throws RESOURCE_NOT_FOUND when missing/expired', async () => {
    const { repo, findByIdForPrincipal } = createRepo();
    const hasher = createHasher();
    const useCase = new GetKnowledgeChatThreadUseCase(repo, hasher);

    const detail = await useCase.execute({
      threadId: 'thread-1',
      principalType: 'member',
      principalId: 'user-1',
    });
    expect(detail.id).toBe('thread-1');
    expect(detail.messages).toHaveLength(2);

    findByIdForPrincipal.mockResolvedValueOnce(null);
    await expect(
      useCase.execute({
        threadId: 'missing',
        principalType: 'member',
        principalId: 'user-1',
      }),
    ).rejects.toThrow(new DomainException(ErrorCode.RESOURCE_NOT_FOUND, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_NOT_FOUND));
  });

  it('renames a thread and rejects blank or overly long titles', async () => {
    const { repo, renameThread } = createRepo();
    const hasher = createHasher();
    const useCase = new RenameKnowledgeChatThreadUseCase(repo, hasher);

    const renamed = await useCase.execute({
      threadId: 'thread-1',
      principalType: 'member',
      principalId: 'user-1',
      title: '  Renamed Thread  ',
    });
    expect(renameThread).toHaveBeenCalledWith('thread-1', 'member', 'user-1', 'scope-hash-1', 'Renamed Thread');
    expect(renamed.title).toBe('Renamed Thread');

    await expect(
      useCase.execute({
        threadId: 'thread-1',
        principalType: 'member',
        principalId: 'user-1',
        title: '   ',
      }),
    ).rejects.toThrow(
      new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_THREAD_ERRORS.INVALID_THREAD_TITLE),
    );

    await expect(
      useCase.execute({
        threadId: 'thread-1',
        principalType: 'member',
        principalId: 'user-1',
        title: 'a'.repeat(KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH + 1),
      }),
    ).rejects.toThrow(
      new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_TITLE_TOO_LONG),
    );
  });

  it('deletes a thread or throws RESOURCE_NOT_FOUND when missing', async () => {
    const { repo, deleteThread } = createRepo();
    const hasher = createHasher();
    const useCase = new DeleteKnowledgeChatThreadUseCase(repo, hasher);

    await expect(
      useCase.execute({
        threadId: 'thread-1',
        principalType: 'member',
        principalId: 'user-1',
      }),
    ).resolves.toBeUndefined();

    deleteThread.mockResolvedValueOnce(false);
    await expect(
      useCase.execute({
        threadId: 'missing',
        principalType: 'member',
        principalId: 'user-1',
      }),
    ).rejects.toThrow(new DomainException(ErrorCode.RESOURCE_NOT_FOUND, KNOWLEDGE_CHAT_THREAD_ERRORS.THREAD_NOT_FOUND));
  });
});
