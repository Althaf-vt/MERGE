import { ClassificationStatus, TicketPriority } from '../../../domain/enums/support.enums';

export const SUPPORT_CLASSIFICATION_RECOVERY_FILTER = {
  'classification.status': ClassificationStatus.PENDING,
} as const;
export const SUPPORT_CLASSIFICATION_RECOVERY_INDEX = 'support_classification_recovery';
export const SUPPORT_CLASSIFICATION_RECOVERY_INDEX_KEYS = { 'classification.status': 1, createdAt: 1, _id: 1 } as const;

export const SUPPORT_ALERT_RECOVERY_FILTER = {
  $or: [
    { priority: TicketPriority.P0 },
    { 'sla.slaFlags.firstResponseBreachedAt': { $type: 'date' as const } },
    { 'sla.slaFlags.resolutionBreachedAt': { $type: 'date' as const } },
  ],
};
export const SUPPORT_ALERT_RECOVERY_SORT = { _id: 1 } as const;
export const SUPPORT_ALERT_RECOVERY_INDEX = 'support_alert_recovery';
export const SUPPORT_ALERT_RECOVERY_INDEX_KEYS = { ...SUPPORT_ALERT_RECOVERY_SORT, priority: 1 } as const;
