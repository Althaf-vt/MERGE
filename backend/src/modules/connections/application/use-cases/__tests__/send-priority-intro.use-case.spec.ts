import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { PriorityIntroAggregate } from '../../../domain/entities/priority-intro.entity';
import { IPriorityIntroRepository } from '../../../domain/interfaces/priority-intro-repository.interface';
import { IBillingFacade } from '../../interfaces/billing-facade.interface';
import { SendPriorityIntroUseCase } from '../send-priority-intro.use-case';

describe('SendPriorityIntroUseCase', () => {
  const createDeps = () => {
    const createIntroMock = jest.fn((entity: PriorityIntroAggregate) => Promise.resolve(entity));
    const isProfileInteractableMock = jest.fn().mockResolvedValue(true);
    const isBlockedBetweenMock = jest.fn().mockResolvedValue(false);
    const deductPriorityCreditMock = jest.fn().mockResolvedValue(undefined);

    const priorityIntroRepo: jest.Mocked<IPriorityIntroRepository> = {
      findById: jest.fn(),
      create: createIntroMock,
      update: jest.fn(),
      findBySenderId: jest.fn(),
      findByRecipientId: jest.fn(),
      findInteractedUserIds: jest.fn(),
    };
    const publicProfileFacade: jest.Mocked<IPublicProfileFacade> = {
      isProfileInteractable: isProfileInteractableMock,
      isBlockedBetween: isBlockedBetweenMock,
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn(),
      blockUser: jest.fn(),
    };
    const billingFacade: jest.Mocked<IBillingFacade> = {
      deductPriorityCredit: deductPriorityCreditMock,
    };

    return {
      createIntroMock,
      isProfileInteractableMock,
      isBlockedBetweenMock,
      deductPriorityCreditMock,
      useCase: new SendPriorityIntroUseCase(priorityIntroRepo, publicProfileFacade, billingFacade),
    };
  };

  it('deducts credit and persists priority intro with domain event when eligible', async () => {
    const { useCase, deductPriorityCreditMock, createIntroMock } = createDeps();

    await useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Nice to meet you!' });

    expect(deductPriorityCreditMock).toHaveBeenCalledWith('user-1');
    expect(createIntroMock).toHaveBeenCalledTimes(1);
    const created = createIntroMock.mock.calls[0][0];
    expect(created.domainEvents).toHaveLength(1);
  });

  it('rejects when target profile is unavailable without deducting credit', async () => {
    const { useCase, isProfileInteractableMock, deductPriorityCreditMock, createIntroMock } = createDeps();
    isProfileInteractableMock.mockResolvedValue(false);

    await expect(
      useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Hello' }),
    ).rejects.toMatchObject({ code: ErrorCode.USER_NOT_FOUND });

    expect(deductPriorityCreditMock).not.toHaveBeenCalled();
    expect(createIntroMock).not.toHaveBeenCalled();
  });

  it('rejects when users are blocked without deducting credit', async () => {
    const { useCase, isBlockedBetweenMock, deductPriorityCreditMock, createIntroMock } = createDeps();
    isBlockedBetweenMock.mockResolvedValue(true);

    await expect(useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Hello' })).rejects.toThrow(
      DomainException,
    );

    expect(deductPriorityCreditMock).not.toHaveBeenCalled();
    expect(createIntroMock).not.toHaveBeenCalled();
  });
});
