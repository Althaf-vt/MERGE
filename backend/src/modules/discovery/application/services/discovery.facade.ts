import { Inject, Injectable } from '@nestjs/common';
import { DiscoveryPreferencePolicy } from '../../domain/utils/discovery-preference-policy.util';
import {
  DiscoveryPreferenceSnapshotDto,
  DiscoveryProfileAttributesDto,
  FindVectorCandidatesCriteriaDto,
  FindVectorCandidatesResultDto,
  IDiscoveryFacade,
} from '../interfaces/discovery-facade.interface';
import {
  FIND_VECTOR_CANDIDATES_USE_CASE,
  IFindVectorCandidatesUseCase,
} from '../interfaces/find-vector-candidates.use-case.interface';

@Injectable()
export class DiscoveryFacade implements IDiscoveryFacade {
  constructor(
    @Inject(FIND_VECTOR_CANDIDATES_USE_CASE)
    private readonly _findVectorCandidatesUseCase: IFindVectorCandidatesUseCase,
  ) {}

  async findVectorCandidatesForPreferences(
    criteria: FindVectorCandidatesCriteriaDto,
  ): Promise<FindVectorCandidatesResultDto> {
    return this._findVectorCandidatesUseCase.execute(criteria);
  }

  doesProfileMatchPreferences(
    profile: DiscoveryProfileAttributesDto,
    preference: DiscoveryPreferenceSnapshotDto | null | undefined,
  ): boolean {
    return DiscoveryPreferencePolicy.doesProfileMatchPreferences(profile, preference);
  }
}
