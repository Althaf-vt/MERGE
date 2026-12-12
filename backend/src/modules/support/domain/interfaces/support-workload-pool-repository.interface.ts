import { SupportAgentWorkload } from '../entities/support-agent-workload.entity';
import { SupportRotationPool } from '../entities/support-rotation-pool.entity';
import { SupportRoutingPoolKey } from '../enums/support.enums';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_AGENT_WORKLOAD_REPOSITORY = 'SUPPORT_AGENT_WORKLOAD_REPOSITORY';
export const SUPPORT_ROTATION_POOL_REPOSITORY = 'SUPPORT_ROTATION_POOL_REPOSITORY';

export interface ISupportAgentWorkloadSlotCommands {
  ensureWorkloadExists(adminId: string): Promise<void>;
  tryReserveSlot(
    adminId: string,
    maxCapacity: number,
    allowOverride: boolean,
    session: SupportTransactionSession,
  ): Promise<SupportAgentWorkload | null>;
  releaseSlot(adminId: string, session: SupportTransactionSession): Promise<SupportAgentWorkload | null>;
}

export interface ISupportAgentWorkloadRepository extends ISupportAgentWorkloadSlotCommands {
  findByAdminId(adminId: string): Promise<SupportAgentWorkload | null>;
  findByAdminIds(adminIds: readonly string[]): Promise<SupportAgentWorkload[]>;
}

export interface ISupportRotationPoolRepository {
  findOrCreateByPoolKey(poolKey: SupportRoutingPoolKey): Promise<SupportRotationPool>;
  advanceCursor(poolKey: SupportRoutingPoolKey, adminId: string): Promise<SupportRotationPool>;
}
