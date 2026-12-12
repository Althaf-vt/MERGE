import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertPendingPage,
  SupportSupervisorAlertPendingQuery,
} from './support-supervisor-alert.types';

export const SUPPORT_SUPERVISOR_ALERT_REPOSITORY = 'SUPPORT_SUPERVISOR_ALERT_REPOSITORY';

export interface ISupportSupervisorAlertRepository {
  ensureDelivery(key: SupportSupervisorAlertDeliveryKey): Promise<void>;
  findPendingDeliveries(query: SupportSupervisorAlertPendingQuery): Promise<SupportSupervisorAlertPendingPage>;
  // Returns the token required to acknowledge this claim, or null if unavailable 
  claimDelivery(key: SupportSupervisorAlertDeliveryKey, now: Date, claimExpiresAt: Date): Promise<string | null>;
  // A newer claim supersedes the previous one, even if the previous worker later completes 
  acknowledgeDelivery(
    key: SupportSupervisorAlertDeliveryKey,
    claimToken: string,
    acknowledgedAt: Date,
  ): Promise<boolean>;
}
