import { SUPPORT_CAPACITY_CONSUMING_STATUSES } from '../../../domain/constants/support.constants';
import { TicketAssignmentStatus } from '../../../domain/enums/support.enums';

export const SUPPORT_UNASSIGNED_ROUTING_FILTER = {
  'assignment.status': TicketAssignmentStatus.UNASSIGNED,
  status: { $in: SUPPORT_CAPACITY_CONSUMING_STATUSES },
};

export const SUPPORT_ROUTING_QUEUE_SORT = {
  effectivePriorityScore: -1,
  'sla.slaBreached': -1,
  'sla.resolutionDueAt': 1,
  createdAt: 1,
  _id: 1,
} as const;

export const SUPPORT_ROUND_ROBIN_QUEUE_INDEX = 'support_round_robin_queue';
