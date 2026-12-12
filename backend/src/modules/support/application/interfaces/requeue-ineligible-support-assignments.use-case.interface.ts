import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';

export const REQUEUE_INELIGIBLE_SUPPORT_ASSIGNMENTS_USE_CASE = 'REQUEUE_INELIGIBLE_SUPPORT_ASSIGNMENTS_USE_CASE';

export interface SupportAssignmentRequeueResult {
  readonly releasedCount: number;
  readonly preservedCount: number;
  readonly drainedPools: readonly SupportRoutingPoolKey[];
}

export interface IRequeueIneligibleSupportAssignmentsUseCase {
  execute(adminId: string): Promise<SupportAssignmentRequeueResult>;
}
