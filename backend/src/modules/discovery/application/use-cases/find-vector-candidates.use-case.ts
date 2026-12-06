import { Inject, Injectable } from "@nestjs/common";
import { ErrorCode } from "../../../../shared/domain/enums/error-code.enum";
import { DomainException } from "../../../../shared/domain/exceptions/domain.exception";
import { CONNECTIONS_FACADE, IConnectionsFacade } from "../../../connections/application/interfaces/connections-facade.interface";
import { IPublicProfileFacade, PUBLIC_PROFILE_FACADE } from "../../../users/application/interfaces/public-profile-facade.interface";
import { DISCOVERY_ERROR_MESSAGES } from "../../domain/constants/discovery-error-messages.constant";
import { DISCOVERY_CONSTANTS } from "../../domain/constants/discovery.constants";
import { DISCOVERY_PASS_REPOSITORY, IDiscoveryPassRepository } from "../../domain/interfaces/discovery-pass-repository.interface";
import { DISCOVERY_REPOSITORY, IDiscoveryRepository } from "../../domain/interfaces/discovery-repository.interface";
import { DiscoveryPreferencePolicy } from "../../domain/utils/discovery-preference-policy.util";
import { FindVectorCandidatesCriteriaDto, FindVectorCandidatesResultDto } from "../interfaces/discovery-facade.interface";
import { IFindVectorCandidatesUseCase } from "../interfaces/find-vector-candidates.use-case.interface";
import { DiscoveryCandidateSnapshotMapper } from "../mappers/discovery-candidate-snapshot.mapper";

@Injectable()
export class FindVectorCandidatesUseCase implements IFindVectorCandidatesUseCase {
    constructor(
        @Inject(DISCOVERY_REPOSITORY) private readonly _repository: IDiscoveryRepository,
        @Inject(DISCOVERY_PASS_REPOSITORY) private readonly _passRepository: IDiscoveryPassRepository,
        @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
        @Inject(CONNECTIONS_FACADE) private readonly _connectionsFacade: IConnectionsFacade,
    ) { }

    async execute(input: FindVectorCandidatesCriteriaDto): Promise<FindVectorCandidatesResultDto> {
        if (!input.userId) {
            throw new DomainException(
                ErrorCode.VALIDATION_FAILED,
                DISCOVERY_ERROR_MESSAGES.USER_ID_REQUIRED,
            );
        }

        const [userContext, interactedIds, passedUserIds, blockedUserIds] = await Promise.all([
            this._repository.getUserSearchContext(input.userId),
            this._connectionsFacade.getInteractedUserIds(input.userId),
            this._passRepository.getPassedUserIds(input.userId),
            this._publicProfileFacade.getBlockedUserIds(input.userId),
        ]);

        if (
            !userContext?.personalityVector ||
            userContext.personalityVector.length !== DISCOVERY_CONSTANTS.PERSONALITY_VECTOR_DIMENSIONS
        ) {
            throw new DomainException(
                ErrorCode.VALIDATION_FAILED,
                DISCOVERY_ERROR_MESSAGES.INVALID_PERSONALITY_VECTOR,
            );
        }

        const limit = Math.min(
            Math.max(input.limit ?? DISCOVERY_CONSTANTS.DEFAULT_LIMIT, 1),
            DISCOVERY_CONSTANTS.MAX_LIMIT,
        );

        const criteria = DiscoveryPreferencePolicy.buildCriteria(
            {
                isGlobal: input.isGlobal,
                radiusKm: input.radiusKm,
                country: input.country,
                state: input.state,
                city: input.city,
                ageMin: input.ageMin,
                ageMax: input.ageMax,
                preferredGenders: input.preferredGenders,
                relationshipGoals: input.relationshipGoals,
                minimumOutnessLevel: input.minimumOutnessLevel,
                hasPhotosOnly: input.hasPhotosOnly,
                openToAdoption: input.openToAdoption,
                immigrationReady: input.immigrationReady,
                educationLevels: input.educationLevels,
                occupation: input.occupation,
                incomeRanges: input.incomeRanges,
                heightMinCm: input.heightMinCm,
                heightMaxCm: input.heightMaxCm,
                diets: input.diets,
                smokingHabits: input.smokingHabits,
                drinkingHabits: input.drinkingHabits,
            },
            userContext.preference,
            {
                includeSavedLifestyleDefaults: input.applySavedLifestyleDefaults ?? true,
            },
        );

        const excludedIds = Array.from(
            new Set([
                input.userId,
                ...interactedIds,
                ...passedUserIds,
                ...blockedUserIds,
                ...(input.extraExcludedIds ?? []),
            ]),
        );

        const candidates = await this._repository.findVectorMatches({
            userContext,
            isGlobal: criteria.isGlobal,
            excludedIds,
            limit,
            skip: 0,
            filters: criteria,
        });

        return DiscoveryCandidateSnapshotMapper.toResultDto(candidates, userContext);
    }
}
