import {
  AdoptionPreference,
  DietType,
  DrinkingHabit,
  ImmigrationReadiness,
  RelationshipGoal,
  SmokingHabit,
} from '../../../../shared/domain/enums/profile-preferences.enums';

export const DISCOVERY_FACADE = 'DISCOVERY_FACADE';

export interface DiscoveryPreferenceSnapshotDto {
  preferredGender: string[];
  preferredAgeMin: number | null;
  preferredAgeMax: number | null;
  relationshipGoals: string | null;
  minimumOutnessLevel: number | null;
  openToAdoption: boolean | null;
  immigrationReady: boolean | null;
}

export interface FindVectorCandidatesCriteriaDto {
  userId: string;
  limit?: number;
  extraExcludedIds?: string[];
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
  applySavedLifestyleDefaults?: boolean;
}

export interface DiscoveryProfileAttributesDto {
  genderIdentity: string | null;
  sexualOrientation: string | null;
  age: number | null;
  outnessLevel: number | null;
  relationshipGoal: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
}

export interface DiscoveryUserContextSnapshotDto {
  id: string;
  genderIdentity: string | null;
  sexualOrientation: string | null;
  age: number | null;
  outnessLevel: number | null;
  relationshipGoal: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
  preference: DiscoveryPreferenceSnapshotDto | null;
}

export interface DiscoveryCandidateSnapshotDto {
  id: string;
  displayName: string;
  age: number | null;
  city: string;
  state: string;
  country: string;
  distanceKm: number;
  matchScore: number;
  genderIdentity: string | null;
  sexualOrientation: string | null;
  outnessLevel: number | null;
  relationshipGoal: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
  preference: DiscoveryPreferenceSnapshotDto | null;
}

export interface FindVectorCandidatesResultDto {
  userContext: DiscoveryUserContextSnapshotDto;
  candidates: DiscoveryCandidateSnapshotDto[];
}

export interface IDiscoveryFacade {
  findVectorCandidatesForPreferences(criteria: FindVectorCandidatesCriteriaDto): Promise<FindVectorCandidatesResultDto>;
  doesProfileMatchPreferences(
    profile: DiscoveryProfileAttributesDto,
    preference: DiscoveryPreferenceSnapshotDto | null | undefined,
  ): boolean;
}
