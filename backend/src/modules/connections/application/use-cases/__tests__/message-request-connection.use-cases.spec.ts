import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ConnectionAggregate } from '../../../domain/entities/connection.entity';
import { ConnectionStatus } from '../../../domain/enums/connection.enums';
import { IConnectionRepository } from '../../../domain/interfaces/connection-repository.interface';
import { DeclinePendingConnectionUseCase } from '../decline-pending-connection.use-case';
import { EnsureAcceptedConnectionUseCase } from '../ensure-accepted-connection.use-case';

describe('MessageRequestConnectionUseCases', () => {
  const createRepoDeps = () => {
    const createMock = jest.fn((entity: ConnectionAggregate) => Promise.resolve(entity));
    const updateMock = jest.fn((entity: ConnectionAggregate) => Promise.resolve(entity));
    const findExistingInteractionMock = jest.fn();

    const repo: jest.Mocked<IConnectionRepository> = {
      findById: jest.fn(),
      create: createMock,
      update: updateMock,
      findExistingInteraction: findExistingInteractionMock,
      findPendingRequest: jest.fn(),
      hasAcceptedMatch: jest.fn(),
      getPaginatedByStatus: jest.fn(),
      findInteractedUserIds: jest.fn(),
    };

    return { repo, createMock, updateMock, findExistingInteractionMock };
  };

  describe('EnsureAcceptedConnectionUseCase', () => {
    it('rejects missing participant IDs', async () => {
      const { repo } = createRepoDeps();
      const useCase = new EnsureAcceptedConnectionUseCase(repo);

      await expect(useCase.execute('', 'user-2')).rejects.toThrow(DomainException);
    });

    it('returns early when an accepted connection already exists', async () => {
      const { repo, updateMock, createMock, findExistingInteractionMock } = createRepoDeps();
      const existing = new ConnectionAggregate({
        id: 'conn-1',
        requesterId: 'user-1',
        recipientId: 'user-2',
        status: ConnectionStatus.ACCEPTED,
      });
      findExistingInteractionMock.mockResolvedValue(existing);

      const useCase = new EnsureAcceptedConnectionUseCase(repo);
      await useCase.execute('user-1', 'user-2');

      expect(updateMock).not.toHaveBeenCalled();
      expect(createMock).not.toHaveBeenCalled();
    });

    it('accepts and updates an existing pending connection', async () => {
      const { repo, updateMock, createMock, findExistingInteractionMock } = createRepoDeps();
      const existing = new ConnectionAggregate({
        id: 'conn-1',
        requesterId: 'user-2',
        recipientId: 'user-1',
        status: ConnectionStatus.PENDING,
      });
      findExistingInteractionMock.mockResolvedValue(existing);

      const useCase = new EnsureAcceptedConnectionUseCase(repo);
      await useCase.execute('user-1', 'user-2');

      expect(existing.status).toBe(ConnectionStatus.ACCEPTED);
      expect(updateMock).toHaveBeenCalledWith(existing);
      expect(createMock).not.toHaveBeenCalled();
    });

    it('creates and accepts a new connection when none exists', async () => {
      const { repo, createMock, findExistingInteractionMock } = createRepoDeps();
      findExistingInteractionMock.mockResolvedValue(null);

      const useCase = new EnsureAcceptedConnectionUseCase(repo);
      await useCase.execute('user-1', 'user-2');

      expect(createMock).toHaveBeenCalledTimes(1);
      const created = createMock.mock.calls[0][0];
      expect(created.status).toBe(ConnectionStatus.ACCEPTED);
      expect(created.domainEvents).toHaveLength(1);
    });
  });

  describe('DeclinePendingConnectionUseCase', () => {
    it('declines an existing pending connection', async () => {
      const { repo, updateMock, findExistingInteractionMock } = createRepoDeps();
      const existing = new ConnectionAggregate({
        id: 'conn-1',
        requesterId: 'user-1',
        recipientId: 'user-2',
        status: ConnectionStatus.PENDING,
      });
      findExistingInteractionMock.mockResolvedValue(existing);

      const useCase = new DeclinePendingConnectionUseCase(repo);
      await useCase.execute('user-1', 'user-2');

      expect(existing.status).toBe(ConnectionStatus.DECLINED);
      expect(updateMock).toHaveBeenCalledWith(existing);
    });

    it('is a no-op when no pending connection exists', async () => {
      const { repo, updateMock, findExistingInteractionMock } = createRepoDeps();
      findExistingInteractionMock.mockResolvedValue(null);

      const useCase = new DeclinePendingConnectionUseCase(repo);
      await useCase.execute('user-1', 'user-2');

      expect(updateMock).not.toHaveBeenCalled();
    });
  });
});
