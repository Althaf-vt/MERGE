export const SUPPORT_RECOVERY_PROGRESS_COLLECTION = 'support_recovery_progress';
export const SUPPORT_RECOVERY_SINGLETON_KEY = 'support_work_recovery';
export const SUPPORT_RECOVERY_DUPLICATE_KEY_CODE = 11000;

export const SUPPORT_RECOVERY_CURSOR_FIELDS = {
  classification: 'cursors.classification',
  firstResponseSla: 'cursors.firstResponseSla',
  resolutionSla: 'cursors.resolutionSla',
  aging: 'cursors.aging',
  storedOccurrences: 'cursors.storedOccurrences',
  legacyAlertConditions: 'cursors.legacyAlertConditions',
  pendingDeliveries: 'cursors.pendingDeliveries',
} as const;
