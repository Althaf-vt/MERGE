export const SUPPORT_SUPERVISOR_ALERT_ELIGIBILITY_SERVICE = 'SUPPORT_SUPERVISOR_ALERT_ELIGIBILITY_SERVICE';

export interface ISupportSupervisorAlertEligibilityService {
  hasOutstandingAlerts(ticketId: string): Promise<boolean>;
}
