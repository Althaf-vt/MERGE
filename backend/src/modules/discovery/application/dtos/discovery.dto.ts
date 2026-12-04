import { Transform } from 'class-transformer';
import {
    ArrayMaxSize,
    IsArray,
    IsBoolean,
    IsEnum,
    IsInt,
    IsMongoId,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';
import {
    AdoptionPreference,
    DietType,
    DrinkingHabit,
    ImmigrationReadiness,
    RelationshipGoal,
    SmokingHabit,
} from '../../../../shared/domain/enums/profile-preferences.enums';
import { DISCOVERY_CONSTANTS } from '../../domain/constants/discovery.constants';

const parseOptionalNumberQueryParam = ({ value }: { value: unknown }): unknown => {
    if (value === undefined || value === null || value === '') {
        return undefined;
    }
    return typeof value === 'number' ? value : Number(value);
};

const parseBooleanQueryParam = ({ value }: { value: unknown }): unknown => {
    if (value === undefined || value === null || value === '') {
        return undefined;
    }
    if (value === true || value === 'true') {
        return true;
    }
    if (value === false || value === 'false') {
        return false;
    }
    return value;
};

const parseStringArrayQueryParam = ({ value }: { value: unknown }): unknown => {
    if (value === undefined || value === null) {
        return undefined;
    }
    if (Array.isArray(value)) {
        return value
            .flatMap((item) => (typeof item === 'string' ? item.split(',') : [item]))
            .map((item) => (typeof item === 'string' ? item.trim() : item))
            .filter((item) => item !== '');
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed.length === 0) {
            return [];
        }
        return trimmed
            .split(',')
            .map((item) => item.trim())
            .filter((item) => item.length > 0);
    }
    return value;
};

const trimOptionalString = ({ value }: { value: unknown }): unknown => {
    if (typeof value !== 'string') {
        return value;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
};

export class GetRecommendationsQueryDto {
    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(1)
    page?: number = DISCOVERY_CONSTANTS.DEFAULT_PAGE;

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(1)
    @Max(DISCOVERY_CONSTANTS.MAX_LIMIT)
    limit?: number = DISCOVERY_CONSTANTS.DEFAULT_LIMIT;

    @IsOptional()
    @Transform(parseBooleanQueryParam)
    @IsBoolean()
    isGlobal?: boolean;

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsNumber()
    @Min(DISCOVERY_CONSTANTS.MIN_RADIUS_KM)
    @Max(DISCOVERY_CONSTANTS.MAX_RADIUS_KM)
    radiusKm?: number;

    @IsOptional()
    @Transform(trimOptionalString)
    @IsString()
    @MaxLength(DISCOVERY_CONSTANTS.MAX_LOCATION_FIELD_LENGTH)
    country?: string;

    @IsOptional()
    @Transform(trimOptionalString)
    @IsString()
    @MaxLength(DISCOVERY_CONSTANTS.MAX_LOCATION_FIELD_LENGTH)
    state?: string;

    @IsOptional()
    @Transform(trimOptionalString)
    @IsString()
    @MaxLength(DISCOVERY_CONSTANTS.MAX_LOCATION_FIELD_LENGTH)
    city?: string;

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(DISCOVERY_CONSTANTS.MIN_AGE)
    @Max(DISCOVERY_CONSTANTS.MAX_AGE)
    ageMin?: number;

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(DISCOVERY_CONSTANTS.MIN_AGE)
    @Max(DISCOVERY_CONSTANTS.MAX_AGE)
    ageMax?: number;

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsString({ each: true })
    preferredGenders?: string[];

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsEnum(RelationshipGoal, { each: true })
    relationshipGoals?: RelationshipGoal[];

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(DISCOVERY_CONSTANTS.MIN_OUTNESS_LEVEL)
    @Max(DISCOVERY_CONSTANTS.MAX_OUTNESS_LEVEL)
    minimumOutnessLevel?: number;

    @IsOptional()
    @Transform(parseBooleanQueryParam)
    @IsBoolean()
    hasPhotosOnly?: boolean;

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsEnum(AdoptionPreference, { each: true })
    openToAdoption?: AdoptionPreference[];

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsEnum(ImmigrationReadiness, { each: true })
    immigrationReady?: ImmigrationReadiness[];

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsString({ each: true })
    educationLevels?: string[];

    @IsOptional()
    @Transform(trimOptionalString)
    @IsString()
    @MaxLength(DISCOVERY_CONSTANTS.MAX_OCCUPATION_LENGTH)
    occupation?: string;

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsString({ each: true })
    incomeRanges?: string[];

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(DISCOVERY_CONSTANTS.MIN_HEIGHT_CM)
    @Max(DISCOVERY_CONSTANTS.MAX_HEIGHT_CM)
    heightMinCm?: number;

    @IsOptional()
    @Transform(parseOptionalNumberQueryParam)
    @IsInt()
    @Min(DISCOVERY_CONSTANTS.MIN_HEIGHT_CM)
    @Max(DISCOVERY_CONSTANTS.MAX_HEIGHT_CM)
    heightMaxCm?: number;

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsEnum(DietType, { each: true })
    diets?: DietType[];

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsEnum(SmokingHabit, { each: true })
    smokingHabits?: SmokingHabit[];

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_FILTER_ARRAY_ITEMS)
    @IsEnum(DrinkingHabit, { each: true })
    drinkingHabits?: DrinkingHabit[];

    @IsOptional()
    @Transform(parseStringArrayQueryParam)
    @IsArray()
    @ArrayMaxSize(DISCOVERY_CONSTANTS.MAX_SESSION_EXCLUDE_IDS)
    @IsMongoId({ each: true })
    excludeIds?: string[];
}

export class PassCandidateDto {
    @IsString()
    @IsNotEmpty()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    targetUserId!: string;
}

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

export interface PaginatedRecommendationsDto {
    data: DiscoveryRecommendationDto[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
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