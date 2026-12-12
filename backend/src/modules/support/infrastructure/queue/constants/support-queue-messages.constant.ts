export const SUPPORT_QUEUE_MESSAGES = {
  INVALID_JOB: 'The Support queue received an unknown job or invalid payload.',
  RECOVERY_SCHEDULER_RESTORE_FAILED: 'Failed to restore the Support recovery scheduler after reconnecting.',
  JOB_FAILED: (name: string) => `Support queue job ${name} failed.`,
} as const;
