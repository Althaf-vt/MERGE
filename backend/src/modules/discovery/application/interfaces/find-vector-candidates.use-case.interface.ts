import { FindVectorCandidatesCriteriaDto, FindVectorCandidatesResultDto } from "./discovery-facade.interface";

export const FIND_VECTOR_CANDIDATES_USE_CASE = 'FIND_VECTOR_CANDIDATES_USE_CASE';

export interface IFindVectorCandidatesUseCase {
    execute(criteria: FindVectorCandidatesCriteriaDto): Promise<FindVectorCandidatesResultDto>;
}
