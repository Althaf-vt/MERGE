import {
  PublicProfileDto,
  PublicProfileEligibilityOptions,
  PublicProfileSummaryDto,
  PublicProfileViewerOptions,
} from './public-profile-facade.interface';

export const GET_PUBLIC_PROFILE_USE_CASE = Symbol('GET_PUBLIC_PROFILE_USE_CASE');

export interface IGetPublicProfileUseCase {
  isProfileInteractable(userId: string): Promise<boolean>;
  isProfileEligible(userId: string): Promise<boolean>;
  isBlockedBetween(userAId: string, userBId: string): Promise<boolean>;
  getBlockedUserIds(userId: string): Promise<string[]>;
  getPublicProfile(userId: string, options?: PublicProfileViewerOptions): Promise<PublicProfileDto | null>;
  getPublicProfiles(
    userIds: string[],
    options?: PublicProfileEligibilityOptions,
  ): Promise<Map<string, PublicProfileSummaryDto>>;
}
