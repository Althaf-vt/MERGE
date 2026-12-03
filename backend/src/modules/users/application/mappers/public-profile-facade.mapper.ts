import { UserAggregate } from "../../domain/entities/user.entity";
import { UserPhoto } from "../../domain/entities/user-photo.entity";
import {
    PublicProfileDto,
    PublicProfileMedicalDto,
    PublicProfileSummaryDto,
    PublicProfileViewerOptions,
} from "../interfaces/public-profile-facade.interface";
import { InfectiousVisibility, PhotoVerificationStatus } from "../../domain/enums/profile.enums";

export class PublicProfileFacadeMapper {
    private static getOrderedApprovedPhotos(user: UserAggregate): UserPhoto[] {
        const approvedPhotos = (user.photos || []).filter(
            (photo) => photo.status === PhotoVerificationStatus.APPROVED,
        );

        return approvedPhotos.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    }

    private static toMedicalDto(
        user: UserAggregate,
        options?: PublicProfileViewerOptions,
    ): PublicProfileMedicalDto | null {
        const medical = user.medicalRecord;
        if (!medical) {
            return null;
        }

        const canViewInfectious =
            medical.infectiousVisibility === InfectiousVisibility.EVERYONE ||
            (medical.infectiousVisibility === InfectiousVisibility.MATCH_ONLY &&
                Boolean(options?.includeMatchOnlyMedical));

        return {
            diabetes: medical.diabetes ?? null,
            bloodPressure: medical.bloodPressure ?? null,
            fertility: medical.fertility ?? null,
            genetic: medical.genetic ?? null,
            infectious: canViewInfectious ? (medical.infectious ?? null) : null,
            infectiousVisibility: medical.infectiousVisibility,
            disability: medical.disability ?? null,
            updatedAt: medical.updatedAt ?? null,
        };
    }

    public static isInteractable(user: UserAggregate): boolean {
        return user.isInteractable();
    }

    public static toSummaryDto(user: UserAggregate): PublicProfileSummaryDto {
        const approvedPhotos = PublicProfileFacadeMapper.getOrderedApprovedPhotos(user);
        const primaryPhoto = approvedPhotos[0];

        return {
            id: user.id as string,
            displayName: user.profile?.displayName ?? 'Unknown',
            customLabel: user.profile?.customLabel ?? null,
            profilePhotoUrl: primaryPhoto?.url ?? null,
            age: user.calculateAge(),
            city: user.profile?.city ?? null,
            country: user.profile?.country ?? null,
            isKycVerified: Boolean(user.kycCompleted),
            isPhotoVerified: approvedPhotos.length > 0,
            isInteractable: user.isInteractable(),
        };
    }

    public static toSummaryDtoMap(users: UserAggregate[]): Map<string, PublicProfileSummaryDto> {
        const resultMap = new Map<string, PublicProfileSummaryDto>();
        for (const user of users) {
            if (user.id && user.isInteractable()) {
                resultMap.set(user.id, PublicProfileFacadeMapper.toSummaryDto(user));
            }
        }
        return resultMap;
    }

    public static toDto(user: UserAggregate, options?: PublicProfileViewerOptions): PublicProfileDto {
        const summary = PublicProfileFacadeMapper.toSummaryDto(user);
        const approvedPhotos = PublicProfileFacadeMapper.getOrderedApprovedPhotos(user);

        return {
            ...summary,
            state: user.profile?.state ?? null,
            bio: user.profile?.bio ?? null,
            genderIdentity: user.profile?.genderIdentity ?? null,
            pronouns: user.profile?.pronouns ?? null,
            sexualOrientation: user.profile?.sexualOrientation ?? null,
            intersex: user.profile?.intersex ?? null,
            outnessLevel: user.profile?.outnessLevel ?? null,
            heightCm: user.profile?.heightCm ?? null,
            languages: user.profile?.languages ?? [],
            education: user.profile?.education ?? [],
            occupation: user.privacySettings?.showOccupation === false ? null : (user.profile?.occupation ?? null),
            incomeRange: user.profile?.incomeRange ?? [],
            religion: user.profile?.religion ?? null,
            disability: user.profile?.disability ?? null,
            interests: user.profile?.interests ?? [],
            selectedTraits: user.profile?.selectedTraits ?? [],
            relationshipGoal: user.profile?.relationshipGoal ?? null,
            relationshipStatus: user.profile?.relationshipStatus ?? null,
            maritalStatus: user.profile?.maritalStatus ?? null,
            openToAdoption: user.profile?.openToAdoption ?? null,
            immigrationReady: user.profile?.immigrationReady ?? null,
            preferredGender: user.preference?.preferredGender ?? [],
            partnerExpectations: user.preference?.partnerExpectations ?? null,
            diet: user.profile?.diet ?? null,
            smokingHabit: user.profile?.smokingHabit ?? null,
            drinkingHabit: user.profile?.drinkingHabit ?? null,
            blurPhotos: Boolean(user.privacySettings?.blurPhotos),
            photos: approvedPhotos.map((photo) => photo.url),
            medicalRecord: PublicProfileFacadeMapper.toMedicalDto(user, options),
        };
    }
}
