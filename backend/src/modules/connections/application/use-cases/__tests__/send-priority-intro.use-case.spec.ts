import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import type {
  IMonetizationSettingsFacade,
  MonetizationPolicyDto,
} from '../../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { PRIORITY_INTRO_ERROR_MESSAGES } from '../../../domain/constants/priority-intro.constants';
import { PriorityIntroAggregate } from '../../../domain/entities/priority-intro.entity';
import type { IPriorityIntroRepository } from '../../../domain/interfaces/priority-intro-repository.interface';
import type { IBillingFacade } from '../../interfaces/billing-facade.interface';
import { SendPriorityIntroUseCase } from '../send-priority-intro.use-case';

const DYNAMIC_INTRO_COST = 3;

const createMonetizationPolicy = (
  overrides: Partial<MonetizationPolicyDto> = {},
): MonetizationPolicyDto => ({
  subscriptionsEnabled: true,
  priorityCreditsEnabled: true,
  priorityIntroCreditCost: 1,
  allowSubscriptionPurchases: true,
  allowCreditPurchases: true,
  ...overrides,
});

describe('SendPriorityIntroUseCase', () => {
  const createDeps = (policyOverrides: Partial<MonetizationPolicyDto> = {}) => {
    const createIntroMock = jest.fn((entity: PriorityIntroAggregate) => Promise.resolve(entity));
    const isProfileInteractableMock = jest.fn().mockResolvedValue(true);
    const isProfileEligibleMock = jest.fn().mockResolvedValue(true);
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
      isProfileEligible: isProfileEligibleMock,
      isBlockedBetween: isBlockedBetweenMock,
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn(),
      blockUser: jest.fn(),
    };
    const billingFacade: jest.Mocked<IBillingFacade> = {
      deductPriorityCredit: deductPriorityCreditMock,
    };
    const monetizationFacade: jest.Mocked<IMonetizationSettingsFacade> = {
      getMonetizationPolicy: jest.fn().mockResolvedValue(createMonetizationPolicy(policyOverrides)),
    };

    return {
      createIntroMock,
      isProfileInteractableMock,
      isProfileEligibleMock,
      isBlockedBetweenMock,
      deductPriorityCreditMock,
      monetizationFacade,
      useCase: new SendPriorityIntroUseCase(
        priorityIntroRepo,
        publicProfileFacade,
        billingFacade,
        monetizationFacade,
      ),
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

  it('rejects when sender or target profile is ineligible without deducting credit', async () => {
    const senderIneligible = createDeps();
    senderIneligible.isProfileEligibleMock.mockImplementation(async (id: string) => id !== 'user-1');

    await expect(
      senderIneligible.useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Hello' }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: PRIORITY_INTRO_ERROR_MESSAGES.SENDER_PROFILE_INELIGIBLE,
    });
    expect(senderIneligible.deductPriorityCreditMock).not.toHaveBeenCalled();

    const targetIneligible = createDeps();
    targetIneligible.isProfileEligibleMock.mockImplementation(async (id: string) => id !== 'user-2');

    await expect(
      targetIneligible.useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Hello' }),
    ).rejects.toMatchObject({
      code: ErrorCode.USER_NOT_FOUND,
      message: PRIORITY_INTRO_ERROR_MESSAGES.TARGET_PROFILE_UNAVAILABLE,
    });
    expect(targetIneligible.deductPriorityCreditMock).not.toHaveBeenCalled();
    expect(targetIneligible.createIntroMock).not.toHaveBeenCalled();
  });

  it('rejects when users are blocked or priorityCreditsEnabled is false without deducting credit', async () => {
    const blockedDeps = createDeps();
    blockedDeps.isBlockedBetweenMock.mockResolvedValue(true);

    await expect(
      blockedDeps.useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Hello' }),
    ).rejects.toThrow(DomainException);
    expect(blockedDeps.deductPriorityCreditMock).not.toHaveBeenCalled();
    expect(blockedDeps.createIntroMock).not.toHaveBeenCalled();

    const disabledDeps = createDeps({ priorityCreditsEnabled: false });
    await expect(
      disabledDeps.useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Hello' }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: PRIORITY_INTRO_ERROR_MESSAGES.PRIORITY_CREDITS_DISABLED,
    });
    expect(disabledDeps.deductPriorityCreditMock).not.toHaveBeenCalled();
    expect(disabledDeps.createIntroMock).not.toHaveBeenCalled();
  });

  it('delegates dynamic cost deduction to Billing facade even when credit purchasing is off', async () => {
    const { useCase, deductPriorityCreditMock, createIntroMock } = createDeps({
      allowCreditPurchases: false,
      priorityIntroCreditCost: DYNAMIC_INTRO_COST,
    });

    await useCase.execute('user-1', { targetUserId: 'user-2', icebreakerMessage: 'Exact balance send' });

    expect(deductPriorityCreditMock).toHaveBeenCalledTimes(1);
    expect(deductPriorityCreditMock).toHaveBeenCalledWith('user-1');
    expect(createIntroMock).toHaveBeenCalledTimes(1);
  });
});
