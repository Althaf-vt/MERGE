import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';

export const ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB = 'ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB';

export interface IEnqueueSupportTicketClassificationJob {
  enqueueClassification(ticketId: string): Promise<void>;
}

export const ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB = 'ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB';

export interface IEnqueueSupportRoutingPoolDrainJob {
  enqueuePoolDrain(poolKey: SupportRoutingPoolKey): Promise<void>;
}

export const ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB = 'ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB';

export interface IEnqueueSupportTicketSlaCheckJob {
  enqueueSlaCheck(ticketId: string): Promise<void>;
}

export const ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB = 'ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB';

export interface IEnqueueSupportSupervisorAlertJob {
  enqueueSupervisorAlert(ticketId: string): Promise<void>;
}

export const ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB = 'ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB';

export interface IEnqueueSupportAttachmentScanJob {
  enqueueAttachmentScan(ticketId: string, messageId: string): Promise<void>;
}
