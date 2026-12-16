import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import type { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { CONNECTION_ERROR_MESSAGES } from '../../../domain/constants/connection.constants';
import { ConnectionAggregate } from '../../../domain/entities/connection.entity';
import type { IConnectionRepository } from '../../../domain/interfaces/connection-repository.interface';
import { SendConnectionRequestUseCase } from '../send-connection-request.use-case';

describe('SendConnectionRequestUseCase', () => {
  const createDeps = () => {
    const connectionRepo = {
      findExistingInteraction: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(async (conn: ConnectionAggregate) => conn),
      update: jest.fn().mockImplementation(async (conn: ConnectionAggregate) => conn),
    } as unknown as jest.Mocked<IConnectionRepository>;
    const publicProfileFacade = {
      isProfileInteractable: jest.fn().mockResolvedValue(true),
      isProfileEligible: jest.fn().mockResolvedValue(true),
      isBlockedBetween: jest.fn().mockResolvedValue(false),
    } as unknown as jest.Mocked<IPublicProfileFacade>;

    return {
      connectionRepo,
      publicProfileFacade,
      useCase: new SendConnectionRequestUseCase(connectionRepo, publicProfileFacade),
    };
  };

  it('enforces profile eligibility on both sender and target while preserving block checks', async () => {
    const deps = createDeps();

    const result = await deps.useCase.execute('sender-1', { targetUserId: 'target-1' });
    expect(result).toEqual({ isMatch: false });
    expect(deps.publicProfileFacade.isProfileEligible).toHaveBeenCalledWith('sender-1');
    expect(deps.publicProfileFacade.isProfileEligible).toHaveBeenCalledWith('target-1');
    expect(deps.connectionRepo.create).toHaveBeenCalledTimes(1);

    deps.publicProfileFacade.isProfileEligible.mockImplementationOnce(async (id: string) => id !== 'sender-1');
    await expect(deps.useCase.execute('sender-1', { targetUserId: 'target-1' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: CONNECTION_ERROR_MESSAGES.SENDER_PROFILE_INELIGIBLE,
    } satisfies Partial<DomainException>);

    deps.publicProfileFacade.isProfileEligible.mockImplementation(async (id: string) => id !== 'target-1');
    await expect(deps.useCase.execute('sender-1', { targetUserId: 'target-1' })).rejects.toMatchObject({
      code: ErrorCode.USER_NOT_FOUND,
      message: CONNECTION_ERROR_MESSAGES.TARGET_PROFILE_UNAVAILABLE,
    } satisfies Partial<DomainException>);

    deps.publicProfileFacade.isProfileEligible.mockResolvedValue(true);
    deps.publicProfileFacade.isBlockedBetween.mockResolvedValueOnce(true);
    await expect(deps.useCase.execute('sender-1', { targetUserId: 'target-1' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: CONNECTION_ERROR_MESSAGES.USERS_BLOCKED,
    } satisfies Partial<DomainException>);
  });
});
