import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { BlockReason } from '../../domain/enums/user.enums';
import { BLOCK_USER_USE_CASE, IBlockUserUseCase } from '../interfaces/block-management.use-case.interface';
import {
  IPublicProfileFacade,
  PublicProfileDto,
  PublicProfileSummaryDto,
  PublicProfileViewerOptions,
} from '../interfaces/public-profile-facade.interface';
import {
  GET_PUBLIC_PROFILE_USE_CASE,
  IGetPublicProfileUseCase,
} from '../interfaces/get-public-profile.use-case.interface';

@Injectable()
export class PublicProfileFacade implements IPublicProfileFacade {
  constructor(
    @Inject(GET_PUBLIC_PROFILE_USE_CASE) private readonly _getPublicProfileUseCase: IGetPublicProfileUseCase,
    @Inject(BLOCK_USER_USE_CASE) private readonly _blockUserUseCase: IBlockUserUseCase,
  ) {}

  async isProfileInteractable(userId: string): Promise<boolean> {
    return this._getPublicProfileUseCase.isProfileInteractable(userId);
  }

  async isBlockedBetween(userAId: string, userBId: string): Promise<boolean> {
    return this._getPublicProfileUseCase.isBlockedBetween(userAId, userBId);
  }

  async getBlockedUserIds(userId: string): Promise<string[]> {
    return this._getPublicProfileUseCase.getBlockedUserIds(userId);
  }

  async getPublicProfile(userId: string, options?: PublicProfileViewerOptions): Promise<PublicProfileDto | null> {
    return this._getPublicProfileUseCase.getPublicProfile(userId, options);
  }

  async getPublicProfiles(userIds: string[]): Promise<Map<string, PublicProfileSummaryDto>> {
    return this._getPublicProfileUseCase.getPublicProfiles(userIds);
  }

  async blockUser(blockerId: string, targetUserId: string, reason?: string): Promise<void> {
    let resolvedReason: BlockReason | undefined;
    if (reason !== undefined) {
      resolvedReason = Object.values(BlockReason).find((candidate) => String(candidate) === reason);
      if (!resolvedReason) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_BLOCK_REASON);
      }
    }

    await this._blockUserUseCase.execute(blockerId, {
      blockedId: targetUserId,
      reason: resolvedReason,
    });
  }
}
