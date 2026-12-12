export interface SupportRoutingPosition {
  readonly effectivePriorityScore: number;
  readonly slaBreached: boolean;
  readonly resolutionDueAt: Date | null;
  readonly createdAt: Date;
  readonly ticketId: string;
}
