import { Inject, Injectable } from "@nestjs/common";
import { FindVectorCandidatesCriteriaDto, FindVectorCandidatesResultDto, IDiscoveryFacade } from "../interfaces/discovery-facade.interface";
import { FIND_VECTOR_CANDIDATES_USE_CASE, IFindVectorCandidatesUseCase } from "../interfaces/find-vector-candidates.use-case.interface";

@Injectable()
export class DiscoveryFacade implements IDiscoveryFacade {
    constructor(
        @Inject(FIND_VECTOR_CANDIDATES_USE_CASE)
        private readonly _findVectorCandidatesUseCase: IFindVectorCandidatesUseCase,
    ) { }

    async findVectorCandidatesForPreferences(
        criteria: FindVectorCandidatesCriteriaDto,
    ): Promise<FindVectorCandidatesResultDto> {
        return this._findVectorCandidatesUseCase.execute(criteria);
    }
}
