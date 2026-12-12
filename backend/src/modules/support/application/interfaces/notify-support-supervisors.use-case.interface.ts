export const NOTIFY_SUPPORT_SUPERVISORS_USE_CASE = 'NOTIFY_SUPPORT_SUPERVISORS_USE_CASE';

export interface SupportSupervisorNotificationOptions {
  readonly pendingPageSize: number;
  readonly claimDurationMs: number;
}

export interface INotifySupportSupervisorsUseCase {
  execute(ticketId: string, options: SupportSupervisorNotificationOptions): Promise<void>;
}
