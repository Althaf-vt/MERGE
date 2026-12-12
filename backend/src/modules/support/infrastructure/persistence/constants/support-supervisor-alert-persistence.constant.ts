export const SUPPORT_SUPERVISOR_ALERT_COLLECTION = 'support_supervisor_alert_deliveries';

export const SUPPORT_SUPERVISOR_ALERT_DELIVERY_INDEX = 'support_supervisor_alert_delivery_key';
export const SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX = 'support_supervisor_alert_pending';
export const SUPPORT_SUPERVISOR_ALERT_TICKET_PENDING_INDEX = 'support_supervisor_alert_ticket_pending';

export const SUPPORT_SUPERVISOR_ALERT_DELIVERY_INDEX_KEYS = {
  ticketId: 1,
  condition: 1,
  episodeKey: 1,
  recipientAdminId: 1,
} as const;

export const SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED = { acknowledgedAt: null } as const;
export const SUPPORT_SUPERVISOR_ALERT_PENDING_SORT = { _id: 1 } as const;
export const SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX_KEYS = {
  acknowledgedAt: 1,
  ...SUPPORT_SUPERVISOR_ALERT_PENDING_SORT,
} as const;
export const SUPPORT_SUPERVISOR_ALERT_TICKET_PENDING_INDEX_KEYS = {
  ticketId: 1,
  ...SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX_KEYS,
} as const;
