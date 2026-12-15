import { DiscoveryPreferenceSnapshotDto, DiscoveryProfileAttributesDto } from './discovery-facade.interface';

export const DOES_PROFILE_MATCH_PREFERENCES_USE_CASE = Symbol('DOES_PROFILE_MATCH_PREFERENCES_USE_CASE');

export interface IDoesProfileMatchPreferencesUseCase {
  execute(
    profile: DiscoveryProfileAttributesDto,
    preference: DiscoveryPreferenceSnapshotDto | null | undefined,
  ): boolean;
}
