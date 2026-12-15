import { DateUtil } from '../../../../shared/domain/utils/date.util';
import { GeoUtil } from '../../../../shared/domain/utils/geo.util';
import { DISCOVERY_CONSTANTS } from '../../domain/constants/discovery.constants';
import {
  DiscoveryCandidate,
  DiscoveryCandidatePreference,
  DiscoveryUserSearchContext,
} from '../../domain/interfaces/discovery.types';
import {
  DiscoveryCandidateSnapshotDto,
  DiscoveryPreferenceSnapshotDto,
  DiscoveryUserContextSnapshotDto,
  FindVectorCandidatesResultDto,
} from '../interfaces/discovery-facade.interface';

export class DiscoveryCandidateSnapshotMapper {
  public static toPreferenceSnapshot(preference?: DiscoveryCandidatePreference): DiscoveryPreferenceSnapshotDto | null {
    if (!preference) {
      return null;
    }

    return {
      preferredGender: preference.preferredGender ?? [],
      preferredAgeMin: preference.preferredAgeMin ?? null,
      preferredAgeMax: preference.preferredAgeMax ?? null,
      relationshipGoals: preference.relationshipGoals ?? null,
      minimumOutnessLevel: preference.minimumOutnessLevel ?? null,
      openToAdoption: preference.openToAdoption ?? null,
      immigrationReady: preference.immigrationReady ?? null,
    };
  }

  public static toUserContextSnapshot(userContext: DiscoveryUserSearchContext): DiscoveryUserContextSnapshotDto {
    return {
      id: userContext.id,
      genderIdentity: userContext.profile?.genderIdentity ?? null,
      sexualOrientation: userContext.profile?.sexualOrientation ?? null,
      age: DateUtil.calculateAge(userContext.kycVerification?.verifiedDOB),
      outnessLevel: userContext.profile?.outnessLevel ?? null,
      relationshipGoal: userContext.profile?.relationshipGoal ?? null,
      openToAdoption: userContext.profile?.openToAdoption ?? null,
      immigrationReady: userContext.profile?.immigrationReady ?? null,
      preference: DiscoveryCandidateSnapshotMapper.toPreferenceSnapshot(userContext.preference),
    };
  }

  public static toCandidateSnapshot(
    candidate: DiscoveryCandidate,
    userContext: DiscoveryUserSearchContext,
  ): DiscoveryCandidateSnapshotDto {
    const distanceKm =
      userContext.location?.coordinates && candidate.location?.coordinates
        ? GeoUtil.calculateHaversineDistanceKm(
            userContext.location.coordinates[0],
            userContext.location.coordinates[1],
            candidate.location.coordinates[0],
            candidate.location.coordinates[1],
          )
        : 0;

    const matchScore = Number(
      ((candidate.matchScore ?? 0) * DISCOVERY_CONSTANTS.SCORE_PERCENTAGE_MULTIPLIER).toFixed(1),
    );

    return {
      id: candidate.id,
      displayName: candidate.profile?.displayName || 'Unknown',
      age: DateUtil.calculateAge(candidate.kycVerification?.verifiedDOB),
      city: candidate.profile?.city || 'Unknown',
      state: candidate.profile?.state || 'Unknown',
      country: candidate.profile?.country || 'Unknown',
      distanceKm,
      matchScore,
      genderIdentity: candidate.profile?.genderIdentity ?? null,
      sexualOrientation: candidate.profile?.sexualOrientation ?? null,
      outnessLevel: candidate.profile?.outnessLevel ?? null,
      relationshipGoal: candidate.profile?.relationshipGoal ?? null,
      openToAdoption: candidate.profile?.openToAdoption ?? null,
      immigrationReady: candidate.profile?.immigrationReady ?? null,
      preference: DiscoveryCandidateSnapshotMapper.toPreferenceSnapshot(candidate.preference),
    };
  }

  public static toCandidateSnapshotList(
    candidates: DiscoveryCandidate[],
    userContext: DiscoveryUserSearchContext,
  ): DiscoveryCandidateSnapshotDto[] {
    return candidates.map((candidate) => DiscoveryCandidateSnapshotMapper.toCandidateSnapshot(candidate, userContext));
  }

  public static toResultDto(
    candidates: DiscoveryCandidate[],
    userContext: DiscoveryUserSearchContext,
  ): FindVectorCandidatesResultDto {
    return {
      userContext: DiscoveryCandidateSnapshotMapper.toUserContextSnapshot(userContext),
      candidates: DiscoveryCandidateSnapshotMapper.toCandidateSnapshotList(candidates, userContext),
    };
  }
}
