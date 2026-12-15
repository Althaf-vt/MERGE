import { Injectable } from '@nestjs/common';
import { DiscoveryPreferencePolicy } from '../../domain/utils/discovery-preference-policy.util';
import { IDoesProfileMatchPreferencesUseCase } from '../interfaces/does-profile-match-preferences.use-case.interface';
import {
  DiscoveryPreferenceSnapshotDto,
  DiscoveryProfileAttributesDto,
} from '../interfaces/discovery-facade.interface';

@Injectable()
export class DoesProfileMatchPreferencesUseCase implements IDoesProfileMatchPreferencesUseCase {
  execute(
    profile: DiscoveryProfileAttributesDto,
    preference: DiscoveryPreferenceSnapshotDto | null | undefined,
  ): boolean {
    return DiscoveryPreferencePolicy.doesProfileMatchPreferences(profile, preference);
  }
}
