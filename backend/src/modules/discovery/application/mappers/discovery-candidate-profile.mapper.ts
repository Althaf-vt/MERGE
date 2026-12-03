import { PublicProfileDto } from "../../../users/application/interfaces/public-profile-facade.interface";
import { IMediaFacade } from "../../../users/application/interfaces/media-facade.interface";
import { DiscoveryUserSearchContext } from "../../domain/interfaces/discovery.types";
import {
    DiscoveryCandidateMedicalDto,
    DiscoveryCandidateProfileDto,
    DiscoveryCompatibilityHighlightDto,
} from "../dtos/discovery.dto";
import { GeoUtil } from "../../../../shared/domain/utils/geo.util";
import {
    DISCOVERY_COMPATIBILITY_LABELS,
    DISCOVERY_CONSTANTS,
} from "../../domain/constants/discovery.constants";

export class DiscoveryCandidateProfileMapper {
    public static async toDto(
        candidateProfile: PublicProfileDto,
        viewerProfile: PublicProfileDto | null,
        viewerSearchContext: DiscoveryUserSearchContext | null,
        candidateSearchContext: DiscoveryUserSearchContext | null,
        mediaFacade: IMediaFacade,
    ): Promise<DiscoveryCandidateProfileDto> {
        const distanceKm = DiscoveryCandidateProfileMapper.calculateDistanceKm(
            viewerSearchContext,
            candidateSearchContext,
        );

        const matchScore = DiscoveryCandidateProfileMapper.calculateCosineMatchPercentage(
            viewerSearchContext?.personalityVector ?? [],
            candidateSearchContext?.personalityVector ?? [],
        );

        const signedPhotos = await DiscoveryCandidateProfileMapper.resolveSignedPhotos(
            candidateProfile.photos,
            mediaFacade,
        );

        const compatibilityHighlights = DiscoveryCandidateProfileMapper.buildCompatibilityHighlights(
            viewerProfile,
            candidateProfile,
        );

        return {
            id: candidateProfile.id,
            displayName: candidateProfile.displayName,
            customLabel: candidateProfile.customLabel,
            age: candidateProfile.age,
            city: candidateProfile.city || 'Unknown',
            state: candidateProfile.state || 'Unknown',
            country: candidateProfile.country || 'Unknown',
            distanceKm,
            matchScore,
            isKycVerified: candidateProfile.isKycVerified,
            isPhotoVerified: candidateProfile.isPhotoVerified,
            bio: candidateProfile.bio,
            photos: signedPhotos,
            blurPhotos: candidateProfile.blurPhotos,
            pronouns: candidateProfile.pronouns,
            genderIdentity: candidateProfile.genderIdentity,
            sexualOrientation: candidateProfile.sexualOrientation,
            intersex: candidateProfile.intersex,
            languages: candidateProfile.languages,
            outnessLevel: candidateProfile.outnessLevel,
            heightCm: candidateProfile.heightCm,
            education: candidateProfile.education,
            occupation: candidateProfile.occupation,
            incomeRange: candidateProfile.incomeRange,
            religion: candidateProfile.religion,
            diet: candidateProfile.diet,
            smokingHabit: candidateProfile.smokingHabit,
            drinkingHabit: candidateProfile.drinkingHabit,
            disability: candidateProfile.disability,
            lookingFor: candidateProfile.preferredGender,
            relationshipGoal: candidateProfile.relationshipGoal,
            relationshipStatus: candidateProfile.relationshipStatus,
            maritalStatus: candidateProfile.maritalStatus,
            openToAdoption: candidateProfile.openToAdoption,
            immigrationReady: candidateProfile.immigrationReady,
            partnerExpectations: candidateProfile.partnerExpectations,
            interests: candidateProfile.interests,
            selectedTraits: candidateProfile.selectedTraits,
            medicalRecord: DiscoveryCandidateProfileMapper.toMedicalDto(candidateProfile.medicalRecord),
            compatibilityHighlights,
        };
    }

    private static calculateDistanceKm(
        viewerContext: DiscoveryUserSearchContext | null,
        candidateContext: DiscoveryUserSearchContext | null,
    ): number {
        const viewerCoords = viewerContext?.location?.coordinates;
        const candidateCoords = candidateContext?.location?.coordinates;
        if (!viewerCoords || !candidateCoords) {
            return 0;
        }
        return GeoUtil.calculateHaversineDistanceKm(
            viewerCoords[0],
            viewerCoords[1],
            candidateCoords[0],
            candidateCoords[1],
        );
    }

    private static calculateCosineMatchPercentage(
        vectorA: number[],
        vectorB: number[],
    ): number {
        if (
            vectorA.length !== DISCOVERY_CONSTANTS.PERSONALITY_VECTOR_DIMENSIONS ||
            vectorB.length !== DISCOVERY_CONSTANTS.PERSONALITY_VECTOR_DIMENSIONS
        ) {
            return 0;
        }

        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < vectorA.length; i += 1) {
            const a = vectorA[i];
            const b = vectorB[i];
            dotProduct += a * b;
            normA += a * a;
            normB += b * b;
        }

        if (normA === 0 || normB === 0) {
            return 0;
        }

        const cosineSimilarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
        const normalizedVectorScore = Math.max(0, Math.min(1, (1 + cosineSimilarity) / 2));

        return Number(
            (normalizedVectorScore * DISCOVERY_CONSTANTS.SCORE_PERCENTAGE_MULTIPLIER).toFixed(1),
        );
    }

    private static async resolveSignedPhotos(
        rawPhotos: string[],
        mediaFacade: IMediaFacade,
    ): Promise<string[]> {
        if (!rawPhotos || rawPhotos.length === 0) {
            return [];
        }

        const resolved = await Promise.all(
            rawPhotos.map((url) =>
                mediaFacade.getPresignedMediaUrl(
                    url,
                    DISCOVERY_CONSTANTS.MEDIA_PRESIGNED_URL_TTL_SECONDS,
                ),
            ),
        );

        return resolved.filter((url): url is string => Boolean(url));
    }

    private static toMedicalDto(
        medical: PublicProfileDto['medicalRecord'],
    ): DiscoveryCandidateMedicalDto | null {
        if (!medical) {
            return null;
        }

        return {
            diabetes: medical.diabetes,
            bloodPressure: medical.bloodPressure,
            fertility: medical.fertility,
            genetic: medical.genetic,
            infectious: medical.infectious,
            infectiousVisibility: medical.infectiousVisibility,
            disability: medical.disability,
            updatedAt: medical.updatedAt ? new Date(medical.updatedAt).toISOString() : null,
        };
    }

    private static buildCompatibilityHighlights(
        viewer: PublicProfileDto | null,
        candidate: PublicProfileDto,
    ): DiscoveryCompatibilityHighlightDto[] {
        if (!viewer) {
            return [];
        }

        const highlights: DiscoveryCompatibilityHighlightDto[] = [];

        if (viewer.relationshipGoal && candidate.relationshipGoal) {
            const isExactGoalMatch = viewer.relationshipGoal === candidate.relationshipGoal;
            highlights.push({
                key: DISCOVERY_COMPATIBILITY_LABELS.GOALS_KEY,
                label: DISCOVERY_COMPATIBILITY_LABELS.GOALS_LABEL,
                status: isExactGoalMatch
                    ? DISCOVERY_COMPATIBILITY_LABELS.STATUS_HIGH_MATCH
                    : DISCOVERY_COMPATIBILITY_LABELS.STATUS_DIFFERENT,
            });
        }

        const familyHighlight = DiscoveryCandidateProfileMapper.evaluateFamilyAlignment(viewer, candidate);
        if (familyHighlight) {
            highlights.push(familyHighlight);
        }

        const lifestyleOverlapCount = [
            viewer.diet && candidate.diet && viewer.diet === candidate.diet,
            viewer.smokingHabit && candidate.smokingHabit && viewer.smokingHabit === candidate.smokingHabit,
            viewer.drinkingHabit && candidate.drinkingHabit && viewer.drinkingHabit === candidate.drinkingHabit,
            viewer.religion && candidate.religion && viewer.religion === candidate.religion,
        ].filter(Boolean).length;

        if (lifestyleOverlapCount > 0) {
            highlights.push({
                key: DISCOVERY_COMPATIBILITY_LABELS.LIFESTYLE_KEY,
                label: DISCOVERY_COMPATIBILITY_LABELS.LIFESTYLE_LABEL,
                status:
                    lifestyleOverlapCount >= DISCOVERY_CONSTANTS.MIN_LIFESTYLE_HIGH_MATCH_COUNT
                        ? DISCOVERY_COMPATIBILITY_LABELS.STATUS_HIGH_MATCH
                        : DISCOVERY_COMPATIBILITY_LABELS.STATUS_SIMILAR,
            });
        }

        const sharedInterestsAndTraits = DiscoveryCandidateProfileMapper.findSharedTerms(
            [...viewer.interests, ...viewer.selectedTraits, ...viewer.languages],
            [...candidate.interests, ...candidate.selectedTraits, ...candidate.languages],
        );

        if (sharedInterestsAndTraits.length > 0) {
            highlights.push({
                key: DISCOVERY_COMPATIBILITY_LABELS.INTERESTS_KEY,
                label: DISCOVERY_COMPATIBILITY_LABELS.INTERESTS_LABEL,
                status:
                    sharedInterestsAndTraits.length >= DISCOVERY_CONSTANTS.MIN_SHARED_HIGH_MATCH_COUNT
                        ? DISCOVERY_COMPATIBILITY_LABELS.STATUS_HIGH_MATCH
                        : DISCOVERY_COMPATIBILITY_LABELS.STATUS_SIMILAR,
                detail: sharedInterestsAndTraits
                    .slice(0, DISCOVERY_CONSTANTS.MAX_SHARED_HIGHLIGHT_ITEMS)
                    .join(', '),
            });
        }

        return highlights;
    }

    private static evaluateFamilyAlignment(
        viewer: PublicProfileDto,
        candidate: PublicProfileDto,
    ): DiscoveryCompatibilityHighlightDto | null {
        if (viewer.openToAdoption && candidate.openToAdoption) {
            if (viewer.openToAdoption === candidate.openToAdoption) {
                return {
                    key: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_KEY,
                    label: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_LABEL,
                    status: DISCOVERY_COMPATIBILITY_LABELS.STATUS_ALIGNED,
                };
            }
            if (
                viewer.openToAdoption === DISCOVERY_CONSTANTS.FLEXIBLE_ADOPTION_OPTION ||
                candidate.openToAdoption === DISCOVERY_CONSTANTS.FLEXIBLE_ADOPTION_OPTION
            ) {
                return {
                    key: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_KEY,
                    label: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_LABEL,
                    status: DISCOVERY_COMPATIBILITY_LABELS.STATUS_OPEN,
                };
            }
        }

        if (viewer.immigrationReady && candidate.immigrationReady) {
            if (viewer.immigrationReady === candidate.immigrationReady) {
                return {
                    key: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_KEY,
                    label: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_LABEL,
                    status: DISCOVERY_COMPATIBILITY_LABELS.STATUS_ALIGNED,
                };
            }
            if (
                viewer.immigrationReady === DISCOVERY_CONSTANTS.FLEXIBLE_IMMIGRATION_OPTION ||
                candidate.immigrationReady === DISCOVERY_CONSTANTS.FLEXIBLE_IMMIGRATION_OPTION
            ) {
                return {
                    key: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_KEY,
                    label: DISCOVERY_COMPATIBILITY_LABELS.FAMILY_LABEL,
                    status: DISCOVERY_COMPATIBILITY_LABELS.STATUS_OPEN,
                };
            }
        }

        return null;
    }

    private static findSharedTerms(viewerTerms: string[], candidateTerms: string[]): string[] {
        const viewerSet = new Set(viewerTerms.map((term) => term.trim().toLowerCase()).filter(Boolean));
        const seen = new Set<string>();
        const shared: string[] = [];

        for (const term of candidateTerms) {
            const normalized = term.trim().toLowerCase();
            if (normalized && viewerSet.has(normalized) && !seen.has(normalized)) {
                seen.add(normalized);
                shared.push(term.trim());
            }
        }

        return shared;
    }
}
