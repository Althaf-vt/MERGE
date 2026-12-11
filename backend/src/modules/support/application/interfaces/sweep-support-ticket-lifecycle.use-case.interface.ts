export interface SupportTicketLifecycleSweepResult {
  readonly resolvedCount: number;
  readonly closedCount: number;
}

export interface ISweepSupportTicketLifecycleUseCase {
  execute(limitPerTransition: number): Promise<SupportTicketLifecycleSweepResult>;
}
