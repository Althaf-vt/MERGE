import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';

export const RECOVER_SUPPORT_WORK_USE_CASE = 'RECOVER_SUPPORT_WORK_USE_CASE';

export interface SupportWorkRecoveryOptions {
  readonly pageSize: number;
  readonly pageBudgetPerSource: number;
  readonly leaseDurationMs: number;
  readonly lifecycleLimitPerTransition: number;
  readonly poolKeys: readonly SupportRoutingPoolKey[];
}

export interface IRecoverSupportWorkUseCase {
  execute(options: SupportWorkRecoveryOptions): Promise<void>;
}
