import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  DEFAULT_MAX_ATTACHMENT_BYTES,
} from '../../../../shared/domain/constants/file-validation.constant';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ClassificationStatus, TicketAssignmentStatus, TicketPriority, TicketStatus } from '../enums/support.enums';

export const SUPPORT_POLICY = {
  TICKET_CODE_PREFIX: 'MRG-TKT',
  INITIAL_VERSION: 1,
  MAX_ACTIVE_TICKETS_PER_USER: 5,
  DEFAULT_MAX_ACTIVE_TICKETS_PER_ADMIN: 10,
  ROUND_ROBIN_ASSIGNMENT_ATTEMPTS: 2,
  DEFAULT_WAITING_FOR_USER_AUTO_RESOLVE_DAYS: 5,
  DEFAULT_RESOLVED_AUTO_CLOSE_DAYS: 7,
  REOPEN_WINDOW_DAYS: 7,
  SLA_AGING_THRESHOLD_RATIO: 0.75,
  PRIORITY_AGING_SCORE_BUMP: 100,
  STAFF_PUBLIC_DISPLAY_ALIAS: 'MERGE Support',
  MAX_ATTACHMENTS_PER_MESSAGE: 5,
  MAX_ATTACHMENT_SIZE_BYTES: DEFAULT_MAX_ATTACHMENT_BYTES,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  SUBJECT_MAX_LENGTH: 200,
  DESCRIPTION_MAX_LENGTH: 5000,
  MESSAGE_BODY_MAX_LENGTH: 5000,
} as const;

export const SUPPORT_MANUAL_ASSIGNMENT_SUMMARY = 'Ticket assigned by a support supervisor.';

export const SUPPORT_SUPERVISOR_ALERT_EPISODE = {
  INITIAL: 'initial',
  REOPENED: 'reopened',
} as const;

export const SUPPORT_TIMED_LIFECYCLE_SUMMARIES = {
  RESOLVED_FOR_INACTIVITY: 'Ticket resolved automatically after no reply from the requester.',
  CLOSED_AFTER_RESOLUTION: 'Ticket closed automatically after the configured resolution period.',
} as const;

export const SUPPORT_ROUND_ROBIN_MESSAGES = {
  ASSIGNED: 'Ticket assigned through round-robin routing.',
  CURSOR_ADVANCE_FAILED: (ticketId: string) => `Failed to advance the routing cursor for assigned ticket ${ticketId}.`,
  ACTIVITY_RECORD_FAILED: (ticketId: string) => `Failed to record the round-robin assignment for ticket ${ticketId}.`,
} as const;

export const SUPPORT_TIME_MS = {
  MS_PER_MINUTE: 60_000,
  MS_PER_DAY: 86_400_000,
} as const;

export const SUPPORT_ACTIVE_USER_TICKET_STATUSES: readonly TicketStatus[] = [
  TicketStatus.OPEN,
  TicketStatus.IN_PROGRESS,
  TicketStatus.WAITING_FOR_USER,
  TicketStatus.WAITING_FOR_INTERNAL,
] as const;

export const SUPPORT_CAPACITY_CONSUMING_STATUSES: readonly TicketStatus[] = [
  TicketStatus.OPEN,
  TicketStatus.IN_PROGRESS,
  TicketStatus.WAITING_FOR_INTERNAL,
] as const;

export const SUPPORT_SLA_MONITORED_STATUSES: readonly TicketStatus[] = [
  TicketStatus.OPEN,
  TicketStatus.IN_PROGRESS,
  TicketStatus.WAITING_FOR_INTERNAL,
];

export const SUPPORT_WAITING_USER_SLA_PRIORITY = TicketPriority.P0;

export const SUPPORT_SLA_AGING_ELIGIBILITY = {
  status: TicketStatus.OPEN,
  assignmentStatus: TicketAssignmentStatus.UNASSIGNED,
  priorities: [TicketPriority.P2, TicketPriority.P3],
} as const;

export const SUPPORT_ROUND_ROBIN_CLASSIFICATION_STATUSES: readonly ClassificationStatus[] = [
  ClassificationStatus.CLASSIFIED,
  ClassificationStatus.CONFIRMED,
];

export const SUPPORT_ROUND_ROBIN_BASE_ELIGIBILITY = {
  assignmentStatus: TicketAssignmentStatus.UNASSIGNED,
  ticketStatuses: SUPPORT_CAPACITY_CONSUMING_STATUSES,
  classificationStatuses: SUPPORT_ROUND_ROBIN_CLASSIFICATION_STATUSES,
} as const;

export const SUPPORT_BASE_PRIORITY_SCORES = {
  P0: 400,
  P1: 300,
  P2: 200,
  P3: 100,
} as const;

export const SUPPORT_DEFAULT_SLA_MINUTES = {
  P0: { firstResponseMinutes: 15, resolutionMinutes: 120 },
  P1: { firstResponseMinutes: 60, resolutionMinutes: 480 },
  P2: { firstResponseMinutes: 240, resolutionMinutes: 1440 },
  P3: { firstResponseMinutes: 1440, resolutionMinutes: 4320 },
} as const;

export const SUPPORT_POOL_REQUIRED_PERMISSIONS = {
  ACCOUNT: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.USERS_VIEW],
  KYC: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.KYC_VIEW],
  BILLING: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.BILLING_VIEW],
  SCENE_PARTNER: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.SCENE_PARTNER_MANAGE],
  LUMEN: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.LUMEN_MANAGE],
  SAFETY: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.SUPPORT_SAFETY_REVIEW],
  GENERAL: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE],
} as const;
