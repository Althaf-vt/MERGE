import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';

export const DRAIN_SUPPORT_ROUTING_POOL_USE_CASE = 'DRAIN_SUPPORT_ROUTING_POOL_USE_CASE';

export interface SupportRoutingPoolDrainResult {
  readonly assignedCount: number;
  readonly skippedCount: number;
  readonly failedCount: number;
  readonly stoppedForCapacity: boolean;
}

export interface IDrainSupportRoutingPoolUseCase {
  execute(poolKey: SupportRoutingPoolKey, limit: number): Promise<SupportRoutingPoolDrainResult>;
}
