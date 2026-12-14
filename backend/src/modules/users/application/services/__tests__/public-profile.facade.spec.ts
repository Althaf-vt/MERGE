import { BlockReason } from '../../../domain/enums/user.enums';
import { IBlockUserUseCase } from '../../interfaces/block-management.use-case.interface';
import { IGetPublicProfileUseCase } from '../../interfaces/get-public-profile.use-case.interface';
import { PublicProfileFacade } from '../public-profile.facade';

describe('PublicProfileFacade', () => {
  const createDeps = () => {
    const getPublicProfileUseCase: jest.Mocked<IGetPublicProfileUseCase> = {
      isProfileInteractable: jest.fn(),
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn(),
    };
    const blockExecuteMock = jest.fn().mockResolvedValue(undefined);
    const blockUserUseCase: jest.Mocked<IBlockUserUseCase> = {
      execute: blockExecuteMock,
    };

    return {
      blockExecuteMock,
      facade: new PublicProfileFacade(getPublicProfileUseCase, blockUserUseCase),
    };
  };

  it('delegates blockUser directly to BlockUserUseCase with optional reason', async () => {
    const { facade, blockExecuteMock } = createDeps();

    await facade.blockUser('user-1', 'user-2', BlockReason.HARASSMENT);
    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', {
      blockedId: 'user-2',
      reason: BlockReason.HARASSMENT,
    });

    await facade.blockUser('user-1', 'user-2');
    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', {
      blockedId: 'user-2',
      reason: undefined,
    });
  });
});
