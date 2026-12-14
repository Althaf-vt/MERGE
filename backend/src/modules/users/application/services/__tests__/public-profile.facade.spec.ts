import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { BlockReason } from '../../../domain/enums/user.enums';
import { IBlockUserUseCase } from '../../interfaces/block-management.use-case.interface';
import { IGetPublicProfileUseCase } from '../../interfaces/get-public-profile.use-case.interface';
import { PublicProfileFacade } from '../public-profile.facade';

describe('PublicProfileFacade', () => {
  const createDeps = () => {
    const isProfileInteractableMock = jest.fn();
    const isBlockedBetweenMock = jest.fn();
    const getBlockedUserIdsMock = jest.fn();
    const getPublicProfileMock = jest.fn();
    const getPublicProfilesMock = jest.fn();
    const blockExecuteMock = jest.fn().mockResolvedValue(undefined);

    const getPublicProfileUseCase: jest.Mocked<IGetPublicProfileUseCase> = {
      isProfileInteractable: isProfileInteractableMock,
      isBlockedBetween: isBlockedBetweenMock,
      getBlockedUserIds: getBlockedUserIdsMock,
      getPublicProfile: getPublicProfileMock,
      getPublicProfiles: getPublicProfilesMock,
    };
    const blockUserUseCase: jest.Mocked<IBlockUserUseCase> = {
      execute: blockExecuteMock,
    };

    return {
      blockExecuteMock,
      facade: new PublicProfileFacade(getPublicProfileUseCase, blockUserUseCase),
    };
  };

  it('delegates blockUser with a valid BlockReason', async () => {
    const { facade, blockExecuteMock } = createDeps();

    await facade.blockUser('user-1', 'user-2', BlockReason.HARASSMENT);

    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', {
      blockedId: 'user-2',
      reason: BlockReason.HARASSMENT,
    });
  });

  it('delegates blockUser with undefined reason when omitted', async () => {
    const { facade, blockExecuteMock } = createDeps();

    await facade.blockUser('user-1', 'user-2');

    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', {
      blockedId: 'user-2',
      reason: undefined,
    });
  });

  it('rejects an invalid block reason without calling BlockUserUseCase', async () => {
    const { facade, blockExecuteMock } = createDeps();

    await expect(facade.blockUser('user-1', 'user-2', 'NOT_A_VALID_REASON')).rejects.toThrow(DomainException);
    await expect(facade.blockUser('user-1', 'user-2', 'NOT_A_VALID_REASON')).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    expect(blockExecuteMock).not.toHaveBeenCalled();
  });
});
