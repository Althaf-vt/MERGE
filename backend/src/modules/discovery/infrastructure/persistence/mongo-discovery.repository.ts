import { Injectable } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, PipelineStage, Types } from "mongoose";
import { DISCOVERY_CONSTANTS } from "../../domain/constants/discovery.constants";
import { IDiscoveryRepository } from "../../domain/interfaces/discovery-repository.interface";
import {
    CanonicalGenderFilter,
    DiscoveryCandidate,
    DiscoveryFilterCriteria,
    DiscoveryUserSearchContext,
    DobDateBounds,
    VectorSearchParams,
} from "../../domain/interfaces/discovery.types";
import { DiscoveryPreferencePolicy } from "../../domain/utils/discovery-preference-policy.util";
import { DiscoveryPersistenceMapper } from "./mappers/discovery-persistence.mapper";

@Injectable()
export class DiscoveryRepository implements IDiscoveryRepository {
    constructor(@InjectConnection() private readonly _connection: Connection) { }

    async getUserSearchContext(userId: string): Promise<DiscoveryUserSearchContext | null> {
        if (!Types.ObjectId.isValid(userId)) {
            return null;
        }
        const user = await this._connection.collection('users').findOne(
            { _id: new Types.ObjectId(userId) },
            { projection: { personalityVector: 1, location: 1, preference: 1 } }
        );
        if (!user) {
            return null;
        }
        return DiscoveryPersistenceMapper.toDomainUserSearchContext(user);
    }

    async findVectorMatches(params: VectorSearchParams): Promise<DiscoveryCandidate[]> {
        const { userContext, isGlobal, excludedIds, limit, skip, filters } = params;
        const collection = this._connection.collection('users');

        const objectIdExcludedIds = (excludedIds || [])
            .filter((id) => Types.ObjectId.isValid(id))
            .map((id) => new Types.ObjectId(id));

        // Restrict $vectorSearch.filter to scalar fields indexed as type: "filter" in Atlas
        const vectorPreFilter: Record<string, unknown> = {
            accountStatus: 'ACTIVE',
            kycCompleted: true,
            _id: { $nin: objectIdExcludedIds },
        };

        const requestedWindow = skip + limit;
        const vectorLimit = Math.min(
            Math.max(
                requestedWindow * DISCOVERY_CONSTANTS.VECTOR_OVERSAMPLE_MULTIPLIER,
                DISCOVERY_CONSTANTS.VECTOR_MIN_OVERSAMPLE_LIMIT,
            ),
            DISCOVERY_CONSTANTS.VECTOR_MAX_LIMIT,
        );
        const numCandidates = Math.min(
            vectorLimit * DISCOVERY_CONSTANTS.VECTOR_NUM_CANDIDATES_MULTIPLIER,
            DISCOVERY_CONSTANTS.VECTOR_MAX_NUM_CANDIDATES,
        );

        const pipeline: PipelineStage[] = [
            {
                $vectorSearch: {
                    index: 'personality_vector_index',
                    path: 'personalityVector',
                    queryVector: userContext.personalityVector,
                    numCandidates,
                    limit: vectorLimit,
                    filter: vectorPreFilter,
                },
            },
        ];

        const postVectorMatch = this._buildPostVectorMatchStage(userContext, isGlobal, filters);
        pipeline.push({ $match: postVectorMatch });

        pipeline.push(
            { $skip: skip },
            { $limit: limit },
            {
                $project: {
                    matchScore: { $meta: 'vectorSearchScore' },
                    profile: 1,
                    preference: 1,
                    kycVerification: 1,
                    privacySettings: 1,
                    photos: 1,
                    location: 1,
                },
            },
        );

        const cursor = collection.aggregate(pipeline);
        const results = await cursor.toArray();

        return DiscoveryPersistenceMapper.toDomainCandidateList(results);
    }

    private _buildPostVectorMatchStage(
        userContext: DiscoveryUserSearchContext,
        isGlobal: boolean,
        filters?: DiscoveryFilterCriteria,
    ): Record<string, unknown> {
        const conditions: Record<string, unknown>[] = [
            { 'profile.isProfileVisible': { $ne: false } },
            {
                'privacySettings.profileVisibility': {
                    $nin: [...DISCOVERY_CONSTANTS.EXCLUDED_PROFILE_VISIBILITIES],
                },
            },
        ];

        if (!isGlobal && userContext.location?.coordinates?.length === 2) {
            const radiusKm = filters?.radiusKm ?? DISCOVERY_CONSTANTS.LOCAL_SEARCH_RADIUS_KM;
            const radiusRadians = radiusKm / DISCOVERY_CONSTANTS.EARTH_RADIUS_KM;
            conditions.push({
                'location.coordinates': {
                    $geoWithin: {
                        $centerSphere: [userContext.location.coordinates, radiusRadians],
                    },
                },
            });
        }

        if (!filters) {
            return { $and: conditions };
        }

        this._appendLocationConditions(conditions, filters);
        this._appendDobCondition(conditions, filters.dobBounds);
        this._appendGenderCondition(conditions, filters.genderFilter);
        this._appendBaseCriteriaConditions(conditions, filters);
        this._appendAdvancedCriteriaConditions(conditions, filters);

        return conditions.length === 1 ? conditions[0] : { $and: conditions };
    }

    private _appendLocationConditions(
        conditions: Record<string, unknown>[],
        filters: DiscoveryFilterCriteria,
    ): void {
        if (filters.country) {
            conditions.push({
                'profile.country': {
                    $regex: `^${DiscoveryPreferencePolicy.escapeRegexPattern(filters.country)}$`,
                    $options: 'i',
                },
            });
        }
        if (filters.state) {
            conditions.push({
                'profile.state': {
                    $regex: `^${DiscoveryPreferencePolicy.escapeRegexPattern(filters.state)}$`,
                    $options: 'i',
                },
            });
        }
        if (filters.city) {
            conditions.push({
                'profile.city': {
                    $regex: `^${DiscoveryPreferencePolicy.escapeRegexPattern(filters.city)}$`,
                    $options: 'i',
                },
            });
        }
    }

    private _appendDobCondition(
        conditions: Record<string, unknown>[],
        dobBounds?: DobDateBounds,
    ): void {
        if (!dobBounds || (!dobBounds.minDob && !dobBounds.maxDob)) {
            return;
        }

        const dobRange: Record<string, Date> = {};
        if (dobBounds.minDob) {
            dobRange.$gte = dobBounds.minDob;
        }
        if (dobBounds.maxDob) {
            dobRange.$lte = dobBounds.maxDob;
        }

        conditions.push({ 'kycVerification.verifiedDOB': dobRange });
    }

    private _appendGenderCondition(
        conditions: Record<string, unknown>[],
        genderFilter?: CanonicalGenderFilter,
    ): void {
        if (!genderFilter) {
            return;
        }

        const { genderIdentities, sexualOrientations } = genderFilter;
        if (genderIdentities.length > 0 && sexualOrientations.length > 0) {
            conditions.push({
                $or: [
                    { 'profile.genderIdentity': { $in: genderIdentities } },
                    { 'profile.sexualOrientation': { $in: sexualOrientations } },
                ],
            });
            return;
        }

        if (genderIdentities.length > 0) {
            conditions.push({ 'profile.genderIdentity': { $in: genderIdentities } });
            return;
        }

        if (sexualOrientations.length > 0) {
            conditions.push({ 'profile.sexualOrientation': { $in: sexualOrientations } });
        }
    }

    private _appendBaseCriteriaConditions(
        conditions: Record<string, unknown>[],
        filters: DiscoveryFilterCriteria,
    ): void {
        if (filters.relationshipGoals && filters.relationshipGoals.length > 0) {
            conditions.push({ 'profile.relationshipGoal': { $in: filters.relationshipGoals } });
        }

        if (filters.minimumOutnessLevel !== undefined) {
            conditions.push({ 'profile.outnessLevel': { $gte: filters.minimumOutnessLevel } });
        }

        if (filters.hasPhotosOnly === true) {
            conditions.push({
                photos: {
                    $elemMatch: { status: DISCOVERY_CONSTANTS.APPROVED_PHOTO_STATUS },
                },
            });
        }
    }

    private _appendAdvancedCriteriaConditions(
        conditions: Record<string, unknown>[],
        filters: DiscoveryFilterCriteria,
    ): void {
        if (filters.openToAdoption && filters.openToAdoption.length > 0) {
            conditions.push({ 'profile.openToAdoption': { $in: filters.openToAdoption } });
        }

        if (filters.immigrationReady && filters.immigrationReady.length > 0) {
            conditions.push({ 'profile.immigrationReady': { $in: filters.immigrationReady } });
        }

        if (filters.educationLevels && filters.educationLevels.length > 0) {
            conditions.push({ 'profile.education': { $in: filters.educationLevels } });
        }

        if (filters.occupationPattern) {
            conditions.push({
                'profile.occupation': {
                    $regex: filters.occupationPattern,
                    $options: 'i',
                },
            });
        }

        if (filters.incomeRanges && filters.incomeRanges.length > 0) {
            conditions.push({ 'profile.incomeRange': { $in: filters.incomeRanges } });
        }

        if (filters.heightMinCm !== undefined || filters.heightMaxCm !== undefined) {
            const heightRange: Record<string, number> = {};
            if (filters.heightMinCm !== undefined) {
                heightRange.$gte = filters.heightMinCm;
            }
            if (filters.heightMaxCm !== undefined) {
                heightRange.$lte = filters.heightMaxCm;
            }
            conditions.push({ 'profile.heightCm': heightRange });
        }

        if (filters.diets && filters.diets.length > 0) {
            conditions.push({ 'profile.diet': { $in: filters.diets } });
        }

        if (filters.smokingHabits && filters.smokingHabits.length > 0) {
            conditions.push({ 'profile.smokingHabit': { $in: filters.smokingHabits } });
        }

        if (filters.drinkingHabits && filters.drinkingHabits.length > 0) {
            conditions.push({ 'profile.drinkingHabit': { $in: filters.drinkingHabits } });
        }
    }
}
