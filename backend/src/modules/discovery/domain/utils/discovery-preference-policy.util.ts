import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  AdoptionPreference,
  ImmigrationReadiness,
  RelationshipGoal,
} from '../../../../shared/domain/enums/profile-preferences.enums';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { DISCOVERY_ERROR_MESSAGES } from '../constants/discovery-error-messages.constant';
import { DISCOVERY_CONSTANTS } from '../constants/discovery.constants';
import {
  BuildFilterCriteriaOptions,
  DiscoveryCandidate,
  DiscoveryCandidatePreference,
  DiscoveryFilterCriteria,
  DiscoveryFilterOverrides,
  DiscoveryGeoLocation,
  DiscoveryPreferenceMatchInput,
  DiscoveryProfileMatchInput,
  DobDateBounds,
} from '../interfaces/discovery.types';
import { GeoUtil } from '../../../../shared/domain/utils/geo.util';
import { DiscoveryIdentityResolver } from './discovery-identity-resolver.util';

const VALID_RELATIONSHIP_GOALS = new Set<string>(Object.values(RelationshipGoal));
const REGEX_META_CHAR_PATTERN = /[.*+?^${}()|[\]\\]/g;
const LAST_HOUR_UTC = 23;
const LAST_MINUTE_UTC = 59;
const LAST_SECOND_UTC = 59;
const LAST_MS_UTC = 999;

// Pure domain policy helpers for Discovery preference merging,
// UTC date-of-birth range calculation, and safe pattern sanitization.
export class DiscoveryPreferencePolicy {
  // Returns true when any entitlement-gated Deep Compatibility filter parameter is present.
  public static hasAdvancedFilterOverrides(overrides: DiscoveryFilterOverrides): boolean {
    return Boolean(
      (overrides.openToAdoption && overrides.openToAdoption.length > 0) ||
      (overrides.immigrationReady && overrides.immigrationReady.length > 0) ||
      (overrides.educationLevels && overrides.educationLevels.length > 0) ||
      (overrides.occupation && overrides.occupation.trim().length > 0) ||
      (overrides.incomeRanges && overrides.incomeRanges.length > 0) ||
      overrides.heightMinCm !== undefined ||
      overrides.heightMaxCm !== undefined ||
      (overrides.diets && overrides.diets.length > 0) ||
      (overrides.smokingHabits && overrides.smokingHabits.length > 0) ||
      (overrides.drinkingHabits && overrides.drinkingHabits.length > 0),
    );
  }

  // Escapes regex metacharacters to prevent ReDoS on free-text filters such as occupation.
  public static escapeRegexPattern(rawValue: string): string {
    return rawValue.trim().replace(REGEX_META_CHAR_PATTERN, '\\$&');
  }

  // Converts inclusive age bounds into UTC `verifiedDOB` bounds matching `DateUtil.calculateAge()`.
  public static calculateDobBounds(
    ageMin?: number,
    ageMax?: number,
    referenceDate: Date = new Date(),
  ): DobDateBounds | undefined {
    if (ageMin === undefined && ageMax === undefined) {
      return undefined;
    }

    const refYear = referenceDate.getUTCFullYear();
    const refMonth = referenceDate.getUTCMonth();
    const refDay = referenceDate.getUTCDate();

    let maxDob: Date | undefined;
    if (ageMin !== undefined) {
      const targetYear = refYear - ageMin;
      const clampedDay = DiscoveryPreferencePolicy.clampUtcDay(targetYear, refMonth, refDay);
      maxDob = new Date(
        Date.UTC(targetYear, refMonth, clampedDay, LAST_HOUR_UTC, LAST_MINUTE_UTC, LAST_SECOND_UTC, LAST_MS_UTC),
      );
    }

    let minDob: Date | undefined;
    if (ageMax !== undefined) {
      const targetYear = refYear - (ageMax + 1);
      const clampedDay = DiscoveryPreferencePolicy.clampUtcDay(targetYear, refMonth, refDay);
      minDob = new Date(Date.UTC(targetYear, refMonth, clampedDay + 1, 0, 0, 0, 0));
    }

    return { minDob, maxDob };
  }

  //   Merges explicit query overrides with saved `User.preference` defaults
  //   and validates effective numeric range invariants.
  public static buildCriteria(
    overrides: DiscoveryFilterOverrides,
    savedPreference?: DiscoveryCandidatePreference,
    options: BuildFilterCriteriaOptions = {},
  ): DiscoveryFilterCriteria {
    const isGlobal = overrides.isGlobal ?? savedPreference?.immigrationReady === true;
    const radiusKm = overrides.radiusKm ?? DISCOVERY_CONSTANTS.LOCAL_SEARCH_RADIUS_KM;

    const ageMin = overrides.ageMin ?? savedPreference?.preferredAgeMin;
    const ageMax = overrides.ageMax ?? savedPreference?.preferredAgeMax;

    if (ageMin !== undefined && ageMax !== undefined && ageMin > ageMax) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, DISCOVERY_ERROR_MESSAGES.INVALID_AGE_RANGE);
    }

    if (
      overrides.heightMinCm !== undefined &&
      overrides.heightMaxCm !== undefined &&
      overrides.heightMinCm > overrides.heightMaxCm
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, DISCOVERY_ERROR_MESSAGES.INVALID_HEIGHT_RANGE);
    }

    const effectiveGenders =
      overrides.preferredGenders !== undefined ? overrides.preferredGenders : savedPreference?.preferredGender;

    const genderFilter = DiscoveryIdentityResolver.resolve(effectiveGenders);

    const relationshipGoals = DiscoveryPreferencePolicy.resolveRelationshipGoals(
      overrides.relationshipGoals,
      savedPreference?.relationshipGoals,
    );

    const minimumOutnessLevel = overrides.minimumOutnessLevel ?? savedPreference?.minimumOutnessLevel;

    const openToAdoption = DiscoveryPreferencePolicy.resolveBooleanStanceFallback(
      overrides.openToAdoption,
      savedPreference?.openToAdoption,
      DISCOVERY_CONSTANTS.FLEXIBLE_ADOPTION_OPTIONS as readonly AdoptionPreference[],
      options.includeSavedLifestyleDefaults,
    );

    const immigrationReady = DiscoveryPreferencePolicy.resolveBooleanStanceFallback(
      overrides.immigrationReady,
      savedPreference?.immigrationReady,
      DISCOVERY_CONSTANTS.FLEXIBLE_IMMIGRATION_OPTIONS as readonly ImmigrationReadiness[],
      options.includeSavedLifestyleDefaults,
    );

    const trimmedOccupation = overrides.occupation?.trim();

    return {
      isGlobal,
      radiusKm,
      country: !isGlobal ? DiscoveryPreferencePolicy.normalizeOptionalString(overrides.country) : undefined,
      state: !isGlobal ? DiscoveryPreferencePolicy.normalizeOptionalString(overrides.state) : undefined,
      city: !isGlobal ? DiscoveryPreferencePolicy.normalizeOptionalString(overrides.city) : undefined,
      ageMin,
      ageMax,
      dobBounds: DiscoveryPreferencePolicy.calculateDobBounds(ageMin, ageMax, options.referenceDate),
      genderFilter,
      relationshipGoals,
      minimumOutnessLevel,
      hasPhotosOnly: overrides.hasPhotosOnly === true ? true : undefined,
      openToAdoption,
      immigrationReady,
      educationLevels: DiscoveryPreferencePolicy.normalizeStringList(overrides.educationLevels),
      occupationPattern: trimmedOccupation
        ? DiscoveryPreferencePolicy.escapeRegexPattern(trimmedOccupation)
        : undefined,
      incomeRanges: DiscoveryPreferencePolicy.normalizeStringList(overrides.incomeRanges),
      heightMinCm: overrides.heightMinCm,
      heightMaxCm: overrides.heightMaxCm,
      diets: DiscoveryPreferencePolicy.normalizeEnumList(overrides.diets),
      smokingHabits: DiscoveryPreferencePolicy.normalizeEnumList(overrides.smokingHabits),
      drinkingHabits: DiscoveryPreferencePolicy.normalizeEnumList(overrides.drinkingHabits),
    };
  }

  private static clampUtcDay(year: number, month: number, day: number): number {
    const probe = new Date(Date.UTC(year, month, day));
    if (probe.getUTCMonth() !== month) {
      return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    }
    return day;
  }

  private static resolveRelationshipGoals(
    overrideGoals?: RelationshipGoal[],
    savedGoal?: RelationshipGoal | string,
  ): RelationshipGoal[] | undefined {
    if (overrideGoals !== undefined) {
      return overrideGoals.length > 0 ? overrideGoals : undefined;
    }
    if (savedGoal && VALID_RELATIONSHIP_GOALS.has(savedGoal)) {
      return [savedGoal as RelationshipGoal];
    }
    return undefined;
  }

  private static resolveBooleanStanceFallback<T extends string>(
    overrideValues: T[] | undefined,
    savedFlag: boolean | undefined,
    flexibleDefaults: readonly T[],
    includeSavedDefault?: boolean,
  ): T[] | undefined {
    if (overrideValues !== undefined) {
      return overrideValues.length > 0 ? overrideValues : undefined;
    }
    if (includeSavedDefault && savedFlag === true) {
      return [...flexibleDefaults];
    }
    return undefined;
  }

  private static normalizeOptionalString(value?: string): string | undefined {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  }

  private static normalizeStringList(values?: string[]): string[] | undefined {
    if (!values || values.length === 0) {
      return undefined;
    }
    const cleaned = values.map((item) => item.trim()).filter((item) => item.length > 0);
    return cleaned.length > 0 ? cleaned : undefined;
  }

  private static normalizeEnumList<T extends string>(values?: T[]): T[] | undefined {
    return values && values.length > 0 ? values : undefined;
  }

  public static doesProfileMatchPreferences(
    profile: DiscoveryProfileMatchInput,
    preference: DiscoveryPreferenceMatchInput | null | undefined,
  ): boolean {
    if (!preference) {
      return true;
    }

    if (preference.preferredGender && preference.preferredGender.length > 0) {
      const genderFilter = DiscoveryIdentityResolver.resolve(preference.preferredGender);
      if (genderFilter) {
        const normalizedIdentity = profile.genderIdentity?.trim().toLowerCase() ?? '';
        const normalizedOrientation = profile.sexualOrientation?.trim().toLowerCase() ?? '';
        const matchesIdentity =
          normalizedIdentity.length > 0 &&
          genderFilter.genderIdentities.some((allowed) => allowed.toLowerCase() === normalizedIdentity);
        const matchesOrientation =
          normalizedOrientation.length > 0 &&
          genderFilter.sexualOrientations.some((allowed) => allowed.toLowerCase() === normalizedOrientation);

        if (!matchesIdentity && !matchesOrientation) {
          return false;
        }
      }
    }

    if (preference.preferredAgeMin !== null && preference.preferredAgeMin !== undefined) {
      if (profile.age === null || profile.age === undefined || profile.age < preference.preferredAgeMin) {
        return false;
      }
    }

    if (preference.preferredAgeMax !== null && preference.preferredAgeMax !== undefined) {
      if (profile.age === null || profile.age === undefined || profile.age > preference.preferredAgeMax) {
        return false;
      }
    }

    if (preference.minimumOutnessLevel !== null && preference.minimumOutnessLevel !== undefined) {
      if (
        profile.outnessLevel === null ||
        profile.outnessLevel === undefined ||
        profile.outnessLevel < preference.minimumOutnessLevel
      ) {
        return false;
      }
    }

    if (preference.relationshipGoals && VALID_RELATIONSHIP_GOALS.has(preference.relationshipGoals)) {
      if (profile.relationshipGoal !== preference.relationshipGoals) {
        return false;
      }
    }

    if (preference.openToAdoption === true) {
      if (!profile.openToAdoption || !DISCOVERY_CONSTANTS.FLEXIBLE_ADOPTION_OPTIONS.includes(profile.openToAdoption)) {
        return false;
      }
    }

    if (preference.immigrationReady === true) {
      if (
        !profile.immigrationReady ||
        !DISCOVERY_CONSTANTS.FLEXIBLE_IMMIGRATION_OPTIONS.includes(profile.immigrationReady)
      ) {
        return false;
      }
    }

    return true;
  }

  // Computes weighted rank score combining similarity (0..1) and distance proximity (0..1).
  public static calculateWeightedRankScore(
    similarityScore: number,
    distanceKm: number | null,
    distanceScaleKm: number,
  ): number {
    const similarity = Math.min(1, Math.max(0, Number.isFinite(similarityScore) ? similarityScore : 0));
    const safeScale = Math.max(DISCOVERY_CONSTANTS.MIN_RANKING_DISTANCE_SCALE_KM, distanceScaleKm);
    const distanceScore =
      distanceKm !== null && Number.isFinite(distanceKm) && distanceKm >= 0
        ? Math.max(0, 1 - distanceKm / safeScale)
        : 0;

    return (
      DISCOVERY_CONSTANTS.SIMILARITY_RANK_WEIGHT * similarity + DISCOVERY_CONSTANTS.DISTANCE_RANK_WEIGHT * distanceScore
    );
  }

  // Sorts candidates by weighted similarity + distance score while preserving original candidate objects.
  public static rankCandidatesByProximityAndSimilarity(
    candidates: DiscoveryCandidate[],
    viewerLocation: DiscoveryGeoLocation | undefined,
    distanceScaleKm: number,
  ): DiscoveryCandidate[] {
    if (!viewerLocation?.coordinates || viewerLocation.coordinates.length !== 2) {
      return [...candidates];
    }

    const [viewerLng, viewerLat] = viewerLocation.coordinates;
    const scored = candidates.map((candidate) => {
      const similarity = candidate.matchScore ?? 0;
      const candidateCoords = candidate.location?.coordinates;
      const distanceKm =
        candidateCoords && candidateCoords.length === 2
          ? GeoUtil.calculateHaversineDistanceKm(viewerLng, viewerLat, candidateCoords[0], candidateCoords[1])
          : null;
      const rankScore = DiscoveryPreferencePolicy.calculateWeightedRankScore(similarity, distanceKm, distanceScaleKm);
      return { candidate, rankScore, similarity, distanceKm };
    });

    scored.sort((a, b) => {
      if (b.rankScore !== a.rankScore) {
        return b.rankScore - a.rankScore;
      }
      if (b.similarity !== a.similarity) {
        return b.similarity - a.similarity;
      }
      const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
      return distA - distB;
    });

    return scored.map((entry) => entry.candidate);
  }
}
