import type { UserPreferenceDetails } from '../../profile/types/profile.types';
import { DISCOVERY_FILTER_BOUNDS, VALID_DISCOVERY_RELATIONSHIP_GOALS } from '../constants/discovery.constants';
import type { DiscoveryFilters, GetRecommendationsQuery, RelationshipGoalFilter } from '../types/discovery.types';

const normalizeSortedArray = (values?: readonly string[]): string[] | undefined => {
    if (values === undefined) return undefined;
    return [...values].map((item) => item.trim()).filter(Boolean).sort();
};

const areStringArraysEqual = (a?: readonly string[], b?: readonly string[]): boolean => {
    const left = [...(a ?? [])].sort();
    const right = [...(b ?? [])].sort();
    if (left.length !== right.length) return false;
    return left.every((val, index) => val === right[index]);
};

export const serializeDiscoveryFilterArgs = (queryArgs?: GetRecommendationsQuery): string => {
    if (!queryArgs) return 'default';

    const normalized = {
        limit: queryArgs.limit ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_LIMIT,
        isGlobal: queryArgs.isGlobal ?? null,
        radiusKm: queryArgs.radiusKm ?? null,
        country: queryArgs.country?.trim() || null,
        state: queryArgs.state?.trim() || null,
        city: queryArgs.city?.trim() || null,
        ageMin: queryArgs.ageMin ?? null,
        ageMax: queryArgs.ageMax ?? null,
        preferredGenders: normalizeSortedArray(queryArgs.preferredGenders) ?? null,
        relationshipGoals: normalizeSortedArray(queryArgs.relationshipGoals) ?? null,
        minimumOutnessLevel: queryArgs.minimumOutnessLevel ?? null,
        hasPhotosOnly: Boolean(queryArgs.hasPhotosOnly),
        openToAdoption: normalizeSortedArray(queryArgs.openToAdoption) ?? null,
        immigrationReady: normalizeSortedArray(queryArgs.immigrationReady) ?? null,
        educationLevels: normalizeSortedArray(queryArgs.educationLevels) ?? null,
        occupation: queryArgs.occupation?.trim() || null,
        incomeRanges: normalizeSortedArray(queryArgs.incomeRanges) ?? null,
        heightMinCm: queryArgs.heightMinCm ?? null,
        heightMaxCm: queryArgs.heightMaxCm ?? null,
        diets: normalizeSortedArray(queryArgs.diets) ?? null,
        smokingHabits: normalizeSortedArray(queryArgs.smokingHabits) ?? null,
        drinkingHabits: normalizeSortedArray(queryArgs.drinkingHabits) ?? null,
    };

    return JSON.stringify(normalized);
};

export const buildDiscoveryQueryParams = (
    params: GetRecommendationsQuery,
): Record<string, string | number | boolean> => {
    const query: Record<string, string | number | boolean> = {};

    const appendString = (key: string, value?: string) => {
        const trimmed = value?.trim();
        if (trimmed) {
            query[key] = trimmed;
        }
    };

    const appendNumber = (key: string, value?: number) => {
        if (value !== undefined && !Number.isNaN(value)) {
            query[key] = value;
        }
    };

    const appendBoolean = (key: string, value?: boolean) => {
        if (value !== undefined) {
            query[key] = value;
        }
    };

    const appendArray = (key: string, values?: readonly string[], sendEmptyAsBlank = false) => {
        if (values === undefined) return;
        const cleaned = values.map((item) => item.trim()).filter(Boolean);
        if (cleaned.length > 0) {
            query[key] = cleaned.join(',');
        } else if (sendEmptyAsBlank) {
            query[key] = '';
        }
    };

    appendNumber('page', params.page);
    appendNumber('limit', params.limit);
    appendBoolean('isGlobal', params.isGlobal);
    appendNumber('radiusKm', params.radiusKm);
    appendString('country', params.country);
    appendString('state', params.state);
    appendString('city', params.city);
    appendNumber('ageMin', params.ageMin);
    appendNumber('ageMax', params.ageMax);
    appendArray('preferredGenders', params.preferredGenders, true);
    appendArray('relationshipGoals', params.relationshipGoals, true);
    appendNumber('minimumOutnessLevel', params.minimumOutnessLevel);
    if (params.hasPhotosOnly) {
        appendBoolean('hasPhotosOnly', true);
    }
    appendArray('openToAdoption', params.openToAdoption);
    appendArray('immigrationReady', params.immigrationReady);
    appendArray('educationLevels', params.educationLevels);
    appendString('occupation', params.occupation);
    appendArray('incomeRanges', params.incomeRanges);
    appendNumber('heightMinCm', params.heightMinCm);
    appendNumber('heightMaxCm', params.heightMaxCm);
    appendArray('diets', params.diets);
    appendArray('smokingHabits', params.smokingHabits);
    appendArray('drinkingHabits', params.drinkingHabits);
    appendArray('excludeIds', params.excludeIds);

    return query;
};

export const buildBaselineDiscoveryFilters = (
    preference?: UserPreferenceDetails | null,
): DiscoveryFilters => {
    const rawGoal = Array.isArray(preference?.relationshipGoals)
        ? preference.relationshipGoals[0]
        : preference?.relationshipGoals ?? preference?.relationShipGoals;

    const relationshipGoals = rawGoal && VALID_DISCOVERY_RELATIONSHIP_GOALS.has(rawGoal)
        ? [rawGoal as RelationshipGoalFilter]
        : undefined;

    return {
        isGlobal: Boolean(preference?.immigrationReady),
        radiusKm: DISCOVERY_FILTER_BOUNDS.DEFAULT_RADIUS_KM,
        ageMin: preference?.preferredAgeMin ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_AGE_MIN,
        ageMax: preference?.preferredAgeMax ?? preference?.prefferedAgeMax ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_AGE_MAX,
        preferredGenders: preference?.preferredGender ? [...preference.preferredGender] : undefined,
        relationshipGoals,
        minimumOutnessLevel: preference?.minimumOutnessLevel,
        hasPhotosOnly: false,
    };
};

export const hasActiveDiscoveryFilterOverrides = (
    filters: DiscoveryFilters,
    baseline: DiscoveryFilters,
): boolean => {
    if (Boolean(filters.isGlobal) !== Boolean(baseline.isGlobal)) return true;
    if ((filters.radiusKm ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_RADIUS_KM) !== (baseline.radiusKm ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_RADIUS_KM)) return true;
    if (filters.country || filters.state || filters.city) return true;
    if (filters.ageMin !== baseline.ageMin || filters.ageMax !== baseline.ageMax) return true;
    if (!areStringArraysEqual(filters.preferredGenders, baseline.preferredGenders)) return true;
    if (!areStringArraysEqual(filters.relationshipGoals, baseline.relationshipGoals)) return true;
    if (filters.minimumOutnessLevel !== baseline.minimumOutnessLevel) return true;
    if (Boolean(filters.hasPhotosOnly)) return true;

    return Boolean(
        (filters.openToAdoption && filters.openToAdoption.length > 0) ||
        (filters.immigrationReady && filters.immigrationReady.length > 0) ||
        (filters.educationLevels && filters.educationLevels.length > 0) ||
        (filters.occupation && filters.occupation.trim().length > 0) ||
        (filters.incomeRanges && filters.incomeRanges.length > 0) ||
        filters.heightMinCm !== undefined ||
        filters.heightMaxCm !== undefined ||
        (filters.diets && filters.diets.length > 0) ||
        (filters.smokingHabits && filters.smokingHabits.length > 0) ||
        (filters.drinkingHabits && filters.drinkingHabits.length > 0),
    );
};
