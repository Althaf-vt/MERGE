import {
  AdoptionPreference,
  DietType,
  DrinkingHabit,
  ImmigrationReadiness,
  RelationshipGoal,
  SmokingHabit,
} from '../../../../shared/domain/enums/profile-preferences.enums';

export interface DiscoveryGeoLocation {
  type: string;
  coordinates: [number, number]; // [longitude, latitude]
}

export interface DiscoveryCandidateProfile {
  displayName?: string;
  customLabel?: string;
  bio?: string;
  city?: string;
  state?: string;
  country?: string;
  genderIdentity?: string;
  sexualOrientation?: string;
  outnessLevel?: number;
  heightCm?: number;
  education?: string[];
  occupation?: string;
  incomeRange?: string[];
  diet?: DietType | string;
  smokingHabit?: SmokingHabit | string;
  drinkingHabit?: DrinkingHabit | string;
  relationshipGoal?: RelationshipGoal | string;
  openToAdoption?: AdoptionPreference | string;
  immigrationReady?: ImmigrationReadiness | string;
}

export interface DiscoveryCandidatePreference {
  preferredGender?: string[];
  preferredAgeMin?: number;
  preferredAgeMax?: number;
  relationshipGoals?: RelationshipGoal | string;
  minimumOutnessLevel?: number;
  openToAdoption?: boolean;
  immigrationReady?: boolean;
}

export interface DiscoveryCandidateKyc {
  verifiedDOB?: Date | string;
}

export interface DiscoveryCandidatePhoto {
  url?: string;
  isPrimary?: boolean;
  status?: string;
}

export interface DiscoveryCandidatePrivacy {
  showAge?: boolean;
  showOccupation?: boolean;
  blurPhotos?: boolean;
  profileVisibility?: string;
}

export interface DiscoveryUserSearchContext {
  id: string;
  personalityVector: number[];
  location: DiscoveryGeoLocation;
  profile?: DiscoveryCandidateProfile;
  kycVerification?: DiscoveryCandidateKyc;
  preference?: DiscoveryCandidatePreference;
}

export interface DiscoveryProfileMatchInput {
  genderIdentity: string | null;
  sexualOrientation: string | null;
  age: number | null;
  outnessLevel: number | null;
  relationshipGoal: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
}

export interface DiscoveryPreferenceMatchInput {
  preferredGender: string[];
  preferredAgeMin: number | null;
  preferredAgeMax: number | null;
  relationshipGoals: string | null;
  minimumOutnessLevel: number | null;
  openToAdoption: boolean | null;
  immigrationReady: boolean | null;
}

export interface DiscoveryCandidate {
  id: string;
  profile?: DiscoveryCandidateProfile;
  preference?: DiscoveryCandidatePreference;
  kycVerification?: DiscoveryCandidateKyc;
  privacySettings?: DiscoveryCandidatePrivacy;
  photos?: DiscoveryCandidatePhoto[];
  location?: DiscoveryGeoLocation;
  matchScore: number; // Derived from Atlas $meta: 'vectorSearchScore'
}

export interface CanonicalGenderFilter {
  genderIdentities: string[];
  sexualOrientations: string[];
}

export interface DobDateBounds {
  minDob?: Date;
  maxDob?: Date;
}

export interface DiscoveryFilterOverrides {
  isGlobal?: boolean;
  radiusKm?: number;
  country?: string;
  state?: string;
  city?: string;
  ageMin?: number;
  ageMax?: number;
  preferredGenders?: string[];
  relationshipGoals?: RelationshipGoal[];
  minimumOutnessLevel?: number;
  hasPhotosOnly?: boolean;
  openToAdoption?: AdoptionPreference[];
  immigrationReady?: ImmigrationReadiness[];
  educationLevels?: string[];
  occupation?: string;
  incomeRanges?: string[];
  heightMinCm?: number;
  heightMaxCm?: number;
  diets?: DietType[];
  smokingHabits?: SmokingHabit[];
  drinkingHabits?: DrinkingHabit[];
}

export interface BuildFilterCriteriaOptions {
  includeSavedLifestyleDefaults?: boolean;
  referenceDate?: Date;
}

export interface DiscoveryFilterCriteria {
  isGlobal: boolean;
  radiusKm: number;
  country?: string;
  state?: string;
  city?: string;
  ageMin?: number;
  ageMax?: number;
  dobBounds?: DobDateBounds;
  genderFilter?: CanonicalGenderFilter;
  relationshipGoals?: RelationshipGoal[];
  minimumOutnessLevel?: number;
  hasPhotosOnly?: boolean;
  openToAdoption?: AdoptionPreference[];
  immigrationReady?: ImmigrationReadiness[];
  educationLevels?: string[];
  occupationPattern?: string;
  incomeRanges?: string[];
  heightMinCm?: number;
  heightMaxCm?: number;
  diets?: DietType[];
  smokingHabits?: SmokingHabit[];
  drinkingHabits?: DrinkingHabit[];
}

export interface VectorSearchParams {
  userContext: DiscoveryUserSearchContext;
  isGlobal: boolean;
  excludedIds: string[];
  limit: number;
  skip: number;
  filters?: DiscoveryFilterCriteria;
  requireCompletedProfile?: boolean;
  fetchExtraForHasMore?: boolean;
}

export interface VectorSearchResult {
  candidates: DiscoveryCandidate[];
  hasMore: boolean;
}
