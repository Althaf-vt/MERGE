import { SUPPORT_ROUND_ROBIN_BASE_ELIGIBILITY } from '../../../domain/constants/support.constants';

export const SUPPORT_UNASSIGNED_ROUTING_FILTER = {
  'assignment.status': SUPPORT_ROUND_ROBIN_BASE_ELIGIBILITY.assignmentStatus,
  status: { $in: SUPPORT_ROUND_ROBIN_BASE_ELIGIBILITY.ticketStatuses },
};

export const SUPPORT_ROUTING_QUEUE_SORT = {
  effectivePriorityScore: -1,
  'sla.slaBreached': -1,
  'sla.resolutionDueAt': 1,
  createdAt: 1,
  _id: 1,
} as const;

export const SUPPORT_ROUND_ROBIN_QUEUE_INDEX = 'support_round_robin_queue';

export const SUPPORT_ROUTING_QUEUE_FIELDS = {
  EFFECTIVE_PRIORITY_SCORE: 'effectivePriorityScore',
  SLA_BREACHED: 'sla.slaBreached',
  RESOLUTION_DUE_AT: 'sla.resolutionDueAt',
  CREATED_AT: 'createdAt',
  ID: '_id',
} as const;

export const SUPPORT_ROUTING_BSON_DATE_TYPE = 'date';
