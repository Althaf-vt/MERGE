export const SUPPORT_RECOVERY_OPERATION = {
  CLASSIFICATION: 'classification',
  FIRST_RESPONSE_SLA: 'first-response SLA',
  RESOLUTION_SLA: 'resolution SLA',
  AGING: 'priority aging',
  STORED_OCCURRENCES: 'stored supervisor alert occurrences',
  ALERT_CONDITIONS: 'supervisor alert conditions',
  PENDING_DELIVERIES: 'pending supervisor alert deliveries',
  ATTACHMENT_SCAN: 'pending attachment scan',
  POOL_DRAIN: 'routing pool drain',
  LIFECYCLE_SWEEP: 'timed ticket lifecycle sweep',
} as const;
