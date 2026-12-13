export const SUPPORT_QUEUE_NAME = 'support';
export const SUPPORT_RECOVERY_SCHEDULER_ID = 'support-recovery';

export const SUPPORT_JOB_NAMES = {
  CLASSIFY_TICKET: 'classify-support-ticket',
  DRAIN_ROUTING_POOL: 'drain-support-routing-pool',
  CHECK_TICKET_SLA: 'check-support-ticket-sla',
  NOTIFY_SUPERVISORS: 'notify-support-supervisors',
  SCAN_ATTACHMENT: 'scan-support-attachment',
  RECOVER_WORK: 'recover-support-work',
} as const;
