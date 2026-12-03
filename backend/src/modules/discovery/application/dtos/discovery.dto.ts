import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class GetRecommendationsQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    limit?: number = 20;

    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isGlobal?: boolean;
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