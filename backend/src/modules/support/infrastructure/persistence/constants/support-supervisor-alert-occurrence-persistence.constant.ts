export const SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_COLLECTION = 'support_supervisor_alert_occurrences';

export const SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_KEY_INDEX = 'support_supervisor_alert_occurrence_key';

export const SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_KEY_INDEX_KEYS = {
  ticketId: 1,
  condition: 1,
  episodeKey: 1,
} as const;

export const SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_SCAN_SORT = { _id: 1 } as const;

export const SUPPORT_OCCURRENCE_MONGO_DUPLICATE_KEY_CODE = 11000;
