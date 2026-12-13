import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { SUPPORT_JOB_NAMES } from '../constants/support-jobs.constant';

interface SupportTicketJobPayload {
  readonly ticketId: string;
}

interface SupportAttachmentScanJobPayload {
  readonly ticketId: string;
  readonly messageId: string;
}

export type SupportJob =
  | { readonly name: typeof SUPPORT_JOB_NAMES.CLASSIFY_TICKET; readonly payload: SupportTicketJobPayload }
  | {
      readonly name: typeof SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL;
      readonly payload: { readonly poolKey: SupportRoutingPoolKey };
    }
  | { readonly name: typeof SUPPORT_JOB_NAMES.CHECK_TICKET_SLA; readonly payload: SupportTicketJobPayload }
  | { readonly name: typeof SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS; readonly payload: SupportTicketJobPayload }
  | { readonly name: typeof SUPPORT_JOB_NAMES.SCAN_ATTACHMENT; readonly payload: SupportAttachmentScanJobPayload }
  | { readonly name: typeof SUPPORT_JOB_NAMES.RECOVER_WORK; readonly payload?: never };
