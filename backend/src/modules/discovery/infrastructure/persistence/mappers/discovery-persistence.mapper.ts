import { Types } from "mongoose";
import { DiscoveryCandidate, DiscoveryCandidatePreference, DiscoveryUserSearchContext } from "../../../domain/interfaces/discovery.types";
import { DiscoveryPass } from "../../../domain/entities/discovery-pass.entity";
import { DiscoveryPassSnapshot } from "../../../domain/interfaces/discovery-pass.types";
import { RawDiscoveryPreferenceDocument } from "../interfaces/discovery-persistence.types";

export class DiscoveryPersistenceMapper {
    public static toDomainUserSearchContext(raw: Record<string, unknown>): DiscoveryUserSearchContext {
        const id = raw._id instanceof Types.ObjectId ? raw._id.toHexString() : String(raw._id);
        return {
            id,
            personalityVector: (raw.personalityVector as number[]) || [],
            location: raw.location as DiscoveryUserSearchContext['location'],
            preference: DiscoveryPersistenceMapper.toDomainPreference(raw.preference),
        };
    }

    public static toDomainCandidate(raw: Record<string, unknown>): DiscoveryCandidate {
        const id = raw._id instanceof Types.ObjectId ? raw._id.toHexString() : String(raw._id);
        return {
            id,
            profile: raw.profile as DiscoveryCandidate['profile'],
            preference: DiscoveryPersistenceMapper.toDomainPreference(raw.preference),
            kycVerification: raw.kycVerification as DiscoveryCandidate['kycVerification'],
            privacySettings: raw.privacySettings as DiscoveryCandidate['privacySettings'],
            photos: raw.photos as DiscoveryCandidate['photos'],
            location: raw.location as DiscoveryCandidate['location'],
            matchScore: (raw.matchScore as number) ?? 0,
        };
    }

    public static toDomainCandidateList(rawList: Record<string, unknown>[]): DiscoveryCandidate[] {
        return rawList.map((raw) => DiscoveryPersistenceMapper.toDomainCandidate(raw));
    }

    public static toPersistencePass(entity: DiscoveryPass): DiscoveryPassSnapshot {
        return entity.toJSON();
    }

    private static toDomainPreference(rawPreference: unknown): DiscoveryCandidatePreference | undefined {
        if (!rawPreference || typeof rawPreference !== 'object') {
            return undefined;
        }

        const pref = rawPreference as RawDiscoveryPreferenceDocument;
        return {
            preferredGender: Array.isArray(pref.preferredGender) ? pref.preferredGender : undefined,
            preferredAgeMin: typeof pref.preferredAgeMin === 'number' ? pref.preferredAgeMin : undefined,
            preferredAgeMax:
                typeof pref.preferredAgeMax === 'number'
                    ? pref.preferredAgeMax
                    : typeof pref.prefferedAgeMax === 'number'
                        ? pref.prefferedAgeMax
                        : undefined,
            relationshipGoals: pref.relationshipGoals ?? pref.relationShipGoals,
            minimumOutnessLevel:
                typeof pref.minimumOutnessLevel === 'number' ? pref.minimumOutnessLevel : undefined,
            openToAdoption: typeof pref.openToAdoption === 'boolean' ? pref.openToAdoption : undefined,
            immigrationReady: typeof pref.immigrationReady === 'boolean' ? pref.immigrationReady : undefined,
        };
    }
}
