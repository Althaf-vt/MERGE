import {
  SupportRecoveryCursors,
  SupportRecoveryCursorUpdate,
  SupportRecoveryLeaseState,
} from '../../../domain/interfaces/support-recovery-progress.interface';
import { SupportTicketDatedCursor } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_RECOVERY_CURSOR_FIELDS } from '../constants/support-recovery-progress-persistence.constant';
import { SupportRecoveryProgressDocument } from '../schemas/support-recovery-progress.schema';

export class SupportRecoveryProgressPersistenceMapper {
  public static emptyCursors(): SupportRecoveryCursors {
    return {
      classification: null,
      firstResponseSla: null,
      resolutionSla: null,
      aging: null,
      storedOccurrences: null,
      legacyAlertConditions: null,
      pendingDeliveries: null,
    };
  }

  public static toLeaseState(document: SupportRecoveryProgressDocument): SupportRecoveryLeaseState {
    const cursors = document.cursors ?? SupportRecoveryProgressPersistenceMapper.emptyCursors();
    return {
      ownerToken: document.ownerToken ?? '',
      leaseExpiresAt: document.leaseExpiresAt ? new Date(document.leaseExpiresAt) : new Date(0),
      cursors: {
        classification: SupportRecoveryProgressPersistenceMapper._cloneDatedCursor(cursors.classification),
        firstResponseSla: SupportRecoveryProgressPersistenceMapper._cloneDatedCursor(cursors.firstResponseSla),
        resolutionSla: SupportRecoveryProgressPersistenceMapper._cloneDatedCursor(cursors.resolutionSla),
        aging: cursors.aging ?? null,
        storedOccurrences: cursors.storedOccurrences ?? null,
        legacyAlertConditions: cursors.legacyAlertConditions ?? null,
        pendingDeliveries: cursors.pendingDeliveries ?? null,
      },
    };
  }

  public static toCursorSetFields(update: SupportRecoveryCursorUpdate): Record<string, unknown> {
    switch (update.source) {
      case 'classification':
      case 'firstResponseSla':
      case 'resolutionSla':
        return {
          [SUPPORT_RECOVERY_CURSOR_FIELDS[update.source]]: SupportRecoveryProgressPersistenceMapper._cloneDatedCursor(
            update.cursor,
          ),
        };
      case 'aging':
      case 'storedOccurrences':
      case 'legacyAlertConditions':
      case 'pendingDeliveries':
        return { [SUPPORT_RECOVERY_CURSOR_FIELDS[update.source]]: update.cursor };
    }
  }

  private static _cloneDatedCursor(
    cursor: SupportTicketDatedCursor | null | undefined,
  ): SupportTicketDatedCursor | null {
    if (!cursor) return null;
    return { sortAt: new Date(cursor.sortAt), ticketId: cursor.ticketId };
  }
}
