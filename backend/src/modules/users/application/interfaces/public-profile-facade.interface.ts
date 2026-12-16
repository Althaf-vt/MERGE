export const PUBLIC_PROFILE_FACADE = 'PUBLIC_PROFILE_FACADE';

// Lightweight public profile representation for list previews, candidate cards,
// connection requests, and avatars.
export interface PublicProfileSummaryDto {
  id: string;
  displayName: string;
  customLabel: string | null;
  profilePhotoUrl: string | null;
  age: number | null;
  city: string | null;
  country: string | null;
  isKycVerified: boolean;
  isPhotoVerified: boolean;
  isInteractable: boolean;
}

export interface PublicProfileMedicalDto {
  diabetes: string | null;
  bloodPressure: string | null;
  fertility: { status: string; details?: string } | null;
  genetic: { status: string; details?: string } | null;
  infectious: { hiv: string; hepatitis: string } | null;
  infectiousVisibility: string;
  disability: { hasDisability: boolean; details?: string } | null;
  updatedAt: Date | null;
}

export interface PublicProfileEligibilityOptions {
  enforceProfileCompletionPolicy?: boolean;
}

export interface PublicProfileViewerOptions extends PublicProfileEligibilityOptions {
  includeMatchOnlyMedical?: boolean;
}

// Comprehensive public profile representation for detailed modal views,
// candidate inspection, and full profile screens.
export interface PublicProfileDto extends PublicProfileSummaryDto {
  state: string | null;
  bio: string | null;
  genderIdentity: string | null;
  pronouns: string | null;
  sexualOrientation: string | null;
  intersex: string | null;
  outnessLevel: number | null;
  heightCm: number | null;
  languages: string[];
  education: string[];
  occupation: string | null;
  incomeRange: string[];
  religion: string | null;
  disability: string | null;
  interests: string[];
  selectedTraits: string[];
  relationshipGoal: string | null;
  relationshipStatus: string | null;
  maritalStatus: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
  preferredGender: string[];
  partnerExpectations: string | null;
  diet: string | null;
  smokingHabit: string | null;
  drinkingHabit: string | null;
  blurPhotos: boolean;
  photos: string[];
  medicalRecord: PublicProfileMedicalDto | null;
}

export interface IPublicProfileFacade {
  // Checks if a target profile exists, is ACTIVE, and is eligible for peer interaction.
  // Replaces direct UserStatus/admin moderation checks in peer modules.
  isProfileInteractable(userId: string): Promise<boolean>;

  // Checks baseline interactability plus requireProfileCompletion policy for scoped consumers.
  isProfileEligible(userId: string): Promise<boolean>;

  // Checks whether either user has blocked the other.
  isBlockedBetween(userAId: string, userBId: string): Promise<boolean>;

  // Retrieves all user IDs blocked by or blocking the specified user.
  getBlockedUserIds(userId: string): Promise<string[]>;

  // Retrieves full public details of a single user.
  // Returns null if the user does not exist, or is inactive/suspended/banned/hidden.
  getPublicProfile(userId: string, options?: PublicProfileViewerOptions): Promise<PublicProfileDto | null>;

  // Bulk hydration method to prevent N+1 queries when loading feeds or candidate lists.
  // Returns a Map of user ID to PublicProfileSummaryDto for all interactable users.
  getPublicProfiles(
    userIds: string[],
    options?: PublicProfileEligibilityOptions,
  ): Promise<Map<string, PublicProfileSummaryDto>>;

  // Blocks targetUserId on behalf of blockerId and emits UserBlockedDomainEvent.
  blockUser(blockerId: string, targetUserId: string, reason?: string): Promise<void>;
}
