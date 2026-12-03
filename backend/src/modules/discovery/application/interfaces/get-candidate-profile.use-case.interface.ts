import { DiscoveryCandidateProfileDto } from "../dtos/discovery.dto";

export const GET_CANDIDATE_PROFILE_USE_CASE = Symbol('GET_CANDIDATE_PROFILE_USE_CASE');

export interface IGetCandidateProfileUseCase {
    execute(viewerId: string, candidateId: string): Promise<DiscoveryCandidateProfileDto>;
}
