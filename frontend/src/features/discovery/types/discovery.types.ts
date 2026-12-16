import type React from 'react';

export interface DiscoveryRecommendationDto {
    id: string;
    displayName: string;
    customLabel?: string;
    age: number | null;
    city: string;
    state: string;
    country: string;
    distanceKm: number;
    matchScore: number;
    bio: string;
    primaryPhotoUrl: string | null;
    blurPhotos: boolean;
}

export type DiscoveryCompatibilityHighlightKey = 'goals' | 'family' | 'lifestyle' | 'interests';

export interface DiscoveryCompatibilityHighlightDto {
    key: DiscoveryCompatibilityHighlightKey;
    label: string;
    status: string;
    detail?: string;
}

export interface DiscoveryCandidateMedicalDto {
    diabetes: string | null;
    bloodPressure: string | null;
    fertility: { status: string; details?: string } | null;
    genetic: { status: string; details?: string } | null;
    infectious: { hiv: string; hepatitis: string } | null;
    infectiousVisibility: string;
    disability: { hasDisability: boolean; details?: string } | null;
    updatedAt: string | null;
}

export interface DiscoveryCandidateProfileDto {
    id: string;
    displayName: string;
    customLabel: string | null;
    age: number | null;
    city: string;
    state: string;
    country: string;
    distanceKm: number;
    matchScore: number;
    isKycVerified: boolean;
    isPhotoVerified: boolean;
    bio: string | null;
    photos: string[];
    blurPhotos: boolean;
    pronouns: string | null;
    genderIdentity: string | null;
    sexualOrientation: string | null;
    intersex: string | null;
    languages: string[];
    outnessLevel: number | null;
    heightCm: number | null;
    education: string[];
    occupation: string | null;
    incomeRange: string[];
    religion: string | null;
    diet: string | null;
    smokingHabit: string | null;
    drinkingHabit: string | null;
    disability: string | null;
    lookingFor: string[];
    relationshipGoal: string | null;
    relationshipStatus: string | null;
    maritalStatus: string | null;
    openToAdoption: string | null;
    immigrationReady: string | null;
    partnerExpectations: string | null;
    interests: string[];
    selectedTraits: string[];
    medicalRecord: DiscoveryCandidateMedicalDto | null;
    compatibilityHighlights: DiscoveryCompatibilityHighlightDto[];
}

export type BlockCandidateReason =
    'PERSONAL_PREFERENCE' | 'INAPPROPRIATE_MESSAGING' | 'HARASSMENT' | 'FAKE_PROFILE' | 'OTHER';

export type RelationshipGoalFilter =
    'LONG_TERM_RELATIONSHIP' | 'MARRIAGE' | 'CASUAL_DATING' | 'FRIENDSHIP' | 'OPEN_TO_OPTIONS';

export type AdoptionPreferenceFilter = 'YES' | 'MAYBE' | 'NO';

export type ImmigrationReadinessFilter = 'YES' | 'OPEN_TO_DISCUSSION' | 'NO';

export type DietTypeFilter =
    'VEGETARIAN' | 'NON_VEGETARIAN' | 'VEGAN' | 'PESCATARIAN' | 'EGGETARIAN' | 'HALAL' | 'KETO' | 'OTHER';

export type SmokingHabitFilter = 'NO' | 'YES' | 'OCCASIONALLY';

export type DrinkingHabitFilter = 'NO' | 'YES' | 'OCCASIONALLY' | 'SOCIALLY';

export interface DiscoveryFilters {
    isGlobal?: boolean;
    radiusKm?: number;
    country?: string;
    state?: string;
    city?: string;
    ageMin?: number;
    ageMax?: number;
    preferredGenders?: string[];
    relationshipGoals?: RelationshipGoalFilter[];
    minimumOutnessLevel?: number;
    hasPhotosOnly?: boolean;
    openToAdoption?: AdoptionPreferenceFilter[];
    immigrationReady?: ImmigrationReadinessFilter[];
    educationLevels?: string[];
    occupation?: string;
    incomeRanges?: string[];
    heightMinCm?: number;
    heightMaxCm?: number;
    diets?: DietTypeFilter[];
    smokingHabits?: SmokingHabitFilter[];
    drinkingHabits?: DrinkingHabitFilter[];
}

export interface GetRecommendationsQuery extends DiscoveryFilters {
    page?: number;
    limit?: number;
    excludeIds?: string[];
}

export interface PassCandidatePayload {
    targetUserId: string;
}

export interface DiscoveryActionsProps {
    onPass: () => void;
    onReviewLater: () => void;
    onShortlist: () => void;
    onConnect: () => void;
    onOpenPriorityIntro: () => void;
    showPriorityIntro?: boolean;
    priorityIntroCreditCost?: number;
    disabled?: boolean;
}

export interface DiscoveryCardProps {
    profile: DiscoveryRecommendationDto;
    onViewProfile?: (profile: DiscoveryRecommendationDto) => void;
    children?: React.ReactNode;
}

export interface DiscoveryEmptyProps {
    onRefresh?: () => void;
    onOpenFilters?: () => void;
    onResetFilters?: () => void;
    onReviewSkipped?: () => void;
    skippedCount?: number;
    isRefreshing?: boolean;
    isFilterActive?: boolean;
}

export interface DiscoveryChipOption<T extends string = string> {
    value: T;
    label: string;
}

export interface DiscoveryFilterDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    currentFilters: DiscoveryFilters;
    baselineFilters?: DiscoveryFilters;
    hasAdvancedFilters?: boolean;
    onApplyFilters: (filters: DiscoveryFilters) => void;
}

export interface PriorityIntroModalProps {
    isOpen: boolean;
    recipientName: string;
    recipientPhotoUrl: string | null;
    onClose: () => void;
    onConfirm: (message: string) => void;
    isSubmitting?: boolean;
    availableCredits?: number;
    isCreditLoading?: boolean;
    creditCost?: number;
    canBuyCredits?: boolean;
    onBuyCredits?: () => void;
}

export type SwipeDirection = 'left' | 'right';

export type ExitDirection = 'left' | 'right' | 'up' | 'down';

export interface SwipeableDiscoveryCardProps {
    profile: DiscoveryRecommendationDto;
    isDragDisabled?: boolean;
    exitDirection?: ExitDirection;
    onSwipeLeft: () => Promise<void> | void;
    onSwipeRight: () => Promise<void> | void;
    onViewProfile?: (profile: DiscoveryRecommendationDto) => void;
    children?: React.ReactNode;
}

export interface CandidatePhotoGalleryProps {
    displayName: string;
    photos: string[];
    blurPhotos: boolean;
    matchScore: number;
    outnessLevel: number | null;
    isKycVerified: boolean;
    isPhotoVerified: boolean;
}

export interface WhyYouMatchCardProps {
    matchScore: number;
    highlights: DiscoveryCompatibilityHighlightDto[];
}

export interface ProfileSectionRow {
    label: string;
    value: string | string[] | null | undefined;
    isBadgeList?: boolean;
}

export interface ProfileSectionCardProps {
    title: string;
    icon: React.ReactNode;
    rows: ProfileSectionRow[];
    emptyText?: string;
}

export interface CandidateMedicalCardProps {
    medicalRecord: DiscoveryCandidateMedicalDto | null;
}

export interface CandidateInterestsCardProps {
    interests: string[];
    selectedTraits: string[];
}

export type CandidateCompletedAction = 'REVIEW_LATER' | 'SHORTLISTED' | 'CONNECTED' | 'MATCHED' | 'PRIORITY_INTRO_SENT';

export interface CandidateDetailActionsProps {
    onPass: () => void;
    onReviewLater: () => void;
    onShortlist: () => void;
    onConnect: () => void;
    onOpenPriorityIntro: () => void;
    showPriorityIntro?: boolean;
    priorityIntroCreditCost?: number;
    completedAction?: CandidateCompletedAction | null;
    disabled?: boolean;
}

export interface BlockCandidateModalProps {
    isOpen: boolean;
    candidateName: string;
    isSubmitting?: boolean;
    onClose: () => void;
    onConfirm: (reason: BlockCandidateReason) => void;
}
