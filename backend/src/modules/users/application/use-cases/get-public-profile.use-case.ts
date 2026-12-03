import { Inject, Injectable } from "@nestjs/common";
import { IUserRepository, USER_REPOSITORY } from "../../domain/interfaces/user-repository.interface";
import { BLOCKED_RELATIONSHIP_REPOSITORY, IBlockedRelationshipRepository } from "../../domain/interfaces/blocked-relationship-repository.interface";
import { PublicProfileFacadeMapper } from "../mappers/public-profile-facade.mapper";
import { PublicProfileDto, PublicProfileSummaryDto, PublicProfileViewerOptions } from "../interfaces/public-profile-facade.interface";
import { IGetPublicProfileUseCase } from "../interfaces/get-public-profile.use-case.interface";

@Injectable()
export class GetPublicProfileUseCase implements IGetPublicProfileUseCase {
    constructor(
        @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
        @Inject(BLOCKED_RELATIONSHIP_REPOSITORY) private readonly _blockedRelationshipRepository: IBlockedRelationshipRepository,
    ) {}

    async isProfileInteractable(userId: string): Promise<boolean> {
        if (!userId) return false;
        const user = await this._userRepository.findById(userId);
        if (!user) return false;
        return user.isInteractable();
    }

    async isBlockedBetween(userAId: string, userBId: string): Promise<boolean> {
        if (!userAId || !userBId || userAId === userBId) {
            return false;
        }
        return this._blockedRelationshipRepository.isBlockedBetween(userAId, userBId);
    }

    async getBlockedUserIds(userId: string): Promise<string[]> {
        if (!userId) {
            return [];
        }
        return this._blockedRelationshipRepository.findBlockedUserIdsForUser(userId);
    }

    async getPublicProfile(userId: string, options?: PublicProfileViewerOptions): Promise<PublicProfileDto | null> {
        if (!userId) return null;
        const user = await this._userRepository.findById(userId);
        if (!user || !user.isInteractable()) return null;
        return PublicProfileFacadeMapper.toDto(user, options);
    }

    async getPublicProfiles(userIds: string[]): Promise<Map<string, PublicProfileSummaryDto>> {
        if (!userIds || userIds.length === 0) return new Map();

        const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
        const users = await this._userRepository.findByIds(uniqueIds);

        return PublicProfileFacadeMapper.toSummaryDtoMap(users);
    }
}
