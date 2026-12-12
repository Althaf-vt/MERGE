import {
  SUPPORT_SLA_AGING_ELIGIBILITY,
  SUPPORT_SLA_MONITORED_STATUSES,
  SUPPORT_WAITING_USER_SLA_PRIORITY,
} from '../../../domain/constants/support.constants';
import { TicketStatus } from '../../../domain/enums/support.enums';

export const SUPPORT_SLA_MONITORING_FILTER = {
  $or: [
    { status: { $in: SUPPORT_SLA_MONITORED_STATUSES } },
    { status: TicketStatus.WAITING_FOR_USER, priority: SUPPORT_WAITING_USER_SLA_PRIORITY },
  ],
};

export const SUPPORT_FIRST_RESPONSE_PENDING_FILTER = {
  'sla.firstRespondedAt': null,
  'sla.slaFlags.firstResponseBreachedAt': null,
};
export const SUPPORT_RESOLUTION_PENDING_FILTER = { 'sla.slaFlags.resolutionBreachedAt': null };
export const SUPPORT_AGING_PENDING_FILTER = {
  'assignment.status': SUPPORT_SLA_AGING_ELIGIBILITY.assignmentStatus,
  status: SUPPORT_SLA_AGING_ELIGIBILITY.status,
  priority: { $in: SUPPORT_SLA_AGING_ELIGIBILITY.priorities },
  'sla.slaFlags.agedAt': null,
};

export const SUPPORT_FIRST_RESPONSE_DUE_SORT = { 'sla.firstResponseDueAt': 1, _id: 1 } as const;
export const SUPPORT_RESOLUTION_DUE_SORT = { 'sla.resolutionDueAt': 1, _id: 1 } as const;
export const SUPPORT_AGING_CURSOR_SORT = { _id: 1 } as const;
export const SUPPORT_AGING_CURSOR_INDEX_KEYS = { status: 1, ...SUPPORT_AGING_CURSOR_SORT } as const;

export const SUPPORT_FIRST_RESPONSE_SLA_INDEX = 'support_pending_first_response_sla';
export const SUPPORT_RESOLUTION_SLA_INDEX = 'support_pending_resolution_sla';
export const SUPPORT_AGING_CURSOR_INDEX = 'support_pending_priority_aging';
