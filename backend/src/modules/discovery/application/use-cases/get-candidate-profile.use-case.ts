import { Inject, Injectable } from "@nestjs/common";
import { IGetCandidateProfileUseCase } from "../interfaces/get-candidate-profile.use-case.interface";
import { DISCOVERY_REPOSITORY, IDiscoveryRepository } from "../../domain/interfaces/discovery-repository.interface";
import { IPublicProfileFacade, PUBLIC_PROFILE_FACADE } from "../../../users/application/interfaces/public-profile-facade.interface";
import { IMediaFacade, MEDIA_FACADE } from "../../../users/application/interfaces/media-facade.interface";
import { DiscoveryCandidateProfileDto } from "../dtos/discovery.dto";
import { DiscoveryCandidateProfileMapper } from "../mappers/discovery-candidate-profile.mapper";
import { DomainException } from "../../../../shared/domain/exceptions/domain.exception";
import { ErrorCode } from "../../../../shared/domain/enums/error-code.enum";
import { DISCOVERY_ERROR_MESSAGES } from "../../domain/constants/discovery-error-messages.constant";

@Injectable()
export class GetCandidateProfileUseCase implements IGetCandidateProfileUseCase {
    constructor(
        @Inject(DISCOVERY_REPOSITORY) private readonly _repository: IDiscoveryRepository,
        @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
        @Inject(MEDIA_FACADE) private readonly _mediaFacade: IMediaFacade,
    ) {}

    async execute(viewerId: string, candidateId: string): Promise<DiscoveryCandidateProfileDto> {
        if (!candidateId || !candidateId.trim()) {
            throw new DomainException(
                ErrorCode.VALIDATION_FAILED,
                DISCOVERY_ERROR_MESSAGES.TARGET_USER_REQUIRED,
            );
        }

        const normalizedCandidateId = candidateId.trim();
        if (normalizedCandidateId === viewerId) {
            throw new DomainException(
                ErrorCode.VALIDATION_FAILED,
                DISCOVERY_ERROR_MESSAGES.CANNOT_VIEW_SELF_PROFILE,
            );
        }

        const isBlocked = await this._publicProfileFacade.isBlockedBetween(viewerId, normalizedCandidateId);
        if (isBlocked) {
            throw new DomainException(
                ErrorCode.USER_NOT_FOUND,
                DISCOVERY_ERROR_MESSAGES.CANDIDATE_PROFILE_UNAVAILABLE,
            );
        }

        const [candidateProfile, viewerProfile, viewerSearchContext, candidateSearchContext] = await Promise.all([
            this._publicProfileFacade.getPublicProfile(normalizedCandidateId, {
                includeMatchOnlyMedical: false,
            }),
            this._publicProfileFacade.getPublicProfile(viewerId),
            this._repository.getUserSearchContext(viewerId),
            this._repository.getUserSearchContext(normalizedCandidateId),
        ]);

        if (!candidateProfile || !candidateProfile.isInteractable) {
            throw new DomainException(
                ErrorCode.USER_NOT_FOUND,
                DISCOVERY_ERROR_MESSAGES.CANDIDATE_PROFILE_UNAVAILABLE,
            );
        }

        return DiscoveryCandidateProfileMapper.toDto(
            candidateProfile,
            viewerProfile,
            viewerSearchContext,
            candidateSearchContext,
            this._mediaFacade,
        );
    }
}
