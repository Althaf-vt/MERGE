import { SupportRoutingPoolKey } from '../enums/support.enums';
import { SupportRoutingPosition } from './support-routing-position.types';

export const SUPPORT_ROUTING_PROGRESS_REPOSITORY = 'SUPPORT_ROUTING_PROGRESS_REPOSITORY';

export interface SupportRoutingScanProgress {
  readonly poolKey: SupportRoutingPoolKey;
  readonly position: SupportRoutingPosition | null;
  readonly version: number;
  readonly updatedAt: Date;
}

export interface ISupportRoutingProgressRepository {
  findOrInitializeByPoolKey(poolKey: SupportRoutingPoolKey): Promise<SupportRoutingScanProgress>;
  checkpointIfVersionMatches(
    poolKey: SupportRoutingPoolKey,
    expectedVersion: number,
    position: SupportRoutingPosition,
  ): Promise<SupportRoutingScanProgress | null>;
  resetIfVersionMatches(
    poolKey: SupportRoutingPoolKey,
    expectedVersion: number,
  ): Promise<SupportRoutingScanProgress | null>;
}
