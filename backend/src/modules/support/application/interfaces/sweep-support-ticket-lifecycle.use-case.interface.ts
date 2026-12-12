export const SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE = 'SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE';

export interface SupportTicketLifecycleSweepResult {
  readonly resolvedCount: number;
  readonly closedCount: number;
}

export interface ISweepSupportTicketLifecycleUseCase {
  execute(limitPerTransition: number): Promise<SupportTicketLifecycleSweepResult>;
}
