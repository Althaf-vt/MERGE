import { SupportTicketDatedCursor } from './support-ticket-repository.interface';

export const SUPPORT_RECOVERY_PROGRESS_REPOSITORY = 'SUPPORT_RECOVERY_PROGRESS_REPOSITORY';

export interface SupportRecoveryCursors {
  readonly classification: SupportTicketDatedCursor | null;
  readonly firstResponseSla: SupportTicketDatedCursor | null;
  readonly resolutionSla: SupportTicketDatedCursor | null;
  readonly aging: string | null;
  readonly storedOccurrences: string | null;
  readonly legacyAlertConditions: string | null;
  readonly pendingDeliveries: string | null;
}

export type SupportRecoveryDatedSource = 'classification' | 'firstResponseSla' | 'resolutionSla';
export type SupportRecoveryIdSource = 'aging' | 'storedOccurrences' | 'legacyAlertConditions' | 'pendingDeliveries';

export type SupportRecoveryCursorUpdate =
  | { readonly source: SupportRecoveryDatedSource; readonly cursor: SupportTicketDatedCursor | null }
  | { readonly source: SupportRecoveryIdSource; readonly cursor: string | null };

export interface SupportRecoveryLeaseState {
  readonly ownerToken: string;
  readonly leaseExpiresAt: Date;
  readonly cursors: SupportRecoveryCursors;
}

export interface ISupportRecoveryProgressRepository {
  tryAcquireLease(now: Date, leaseDurationMs: number): Promise<SupportRecoveryLeaseState | null>;
  renewLease(ownerToken: string, now: Date, leaseDurationMs: number): Promise<Date | null>;
  checkpointCursor(ownerToken: string, now: Date, update: SupportRecoveryCursorUpdate): Promise<boolean>;
  releaseLease(ownerToken: string, now: Date): Promise<boolean>;
}
