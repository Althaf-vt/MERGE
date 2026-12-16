import { Inject, Injectable } from '@nestjs/common';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import {
  BLOCKED_RELATIONSHIP_REPOSITORY,
  IBlockedRelationshipRepository,
} from '../../domain/interfaces/blocked-relationship-repository.interface';
import { PublicProfileFacadeMapper } from '../mappers/public-profile-facade.mapper';
import {
  PublicProfileDto,
  PublicProfileEligibilityOptions,
  PublicProfileSummaryDto,
  PublicProfileViewerOptions,
} from '../interfaces/public-profile-facade.interface';
import { IGetPublicProfileUseCase } from '../interfaces/get-public-profile.use-case.interface';

@Injectable()
export class GetPublicProfileUseCase implements IGetPublicProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(BLOCKED_RELATIONSHIP_REPOSITORY)
    private readonly _blockedRelationshipRepository: IBlockedRelationshipRepository,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async isProfileInteractable(userId: string): Promise<boolean> {
    if (!userId) return false;
    const user = await this._userRepository.findById(userId);
    if (!user) return false;
    return user.isInteractable();
  }

  async isProfileEligible(userId: string): Promise<boolean> {
    if (!userId) return false;

    const [user, authPolicy] = await Promise.all([
      this._userRepository.findById(userId),
      this._authSettingsFacade.getAuthPolicy(),
    ]);

    if (!user) return false;
    return user.isProfileEligible(authPolicy.requireProfileCompletion);
  }

  async isBlockedBetween(userAId: string, userBId: string): Promise<boolean> {
    if (!userAId || !userBId || userAId === userBId) {
      return false;
    }
    return this._blockedRelationshipRepository.isBlockedBetween(userAId, userBId);
  }

  async getBlockedUserIds(userId: string): Promise<string[]> {
    if (!userId) {
      return [];
    }
    return this._blockedRelationshipRepository.findBlockedUserIdsForUser(userId);
  }

  async getPublicProfile(userId: string, options?: PublicProfileViewerOptions): Promise<PublicProfileDto | null> {
    if (!userId) return null;

    const user = await this._userRepository.findById(userId);
    if (!user) return null;

    if (options?.enforceProfileCompletionPolicy) {
      const authPolicy = await this._authSettingsFacade.getAuthPolicy();
      if (!user.isProfileEligible(authPolicy.requireProfileCompletion)) {
        return null;
      }
    } else if (!user.isInteractable()) {
      return null;
    }

    return PublicProfileFacadeMapper.toDto(user, options);
  }

  async getPublicProfiles(
    userIds: string[],
    options?: PublicProfileEligibilityOptions,
  ): Promise<Map<string, PublicProfileSummaryDto>> {
    if (!userIds || userIds.length === 0) return new Map();

    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    const users = await this._userRepository.findByIds(uniqueIds);

    const requireCompletion = options?.enforceProfileCompletionPolicy
      ? (await this._authSettingsFacade.getAuthPolicy()).requireProfileCompletion
      : undefined;

    const eligibleUsers = users.filter((user) =>
      requireCompletion !== undefined ? user.isProfileEligible(requireCompletion) : user.isInteractable(),
    );

    return PublicProfileFacadeMapper.toSummaryDtoMap(eligibleUsers);
  }
}
