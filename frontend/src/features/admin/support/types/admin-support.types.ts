export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_FOR_USER' | 'WAITING_FOR_INTERNAL' | 'RESOLVED' | 'CLOSED';

export type TicketPriority = 'P0' | 'P1' | 'P2' | 'P3';

export type TicketCategory =
    | 'ACCOUNT_ACCESS'
    | 'KYC_VERIFICATION'
    | 'BILLING_PAYMENTS'
    | 'SCENE_PARTNER'
    | 'LUMEN_MATCHMAKING'
    | 'SAFETY_AND_APPEALS'
    | 'GENERAL_TECHNICAL';

export type SupportTopic =
    | 'ACCOUNT_ACCESS:LOGIN_LOCKOUT'
    | 'ACCOUNT_ACCESS:PASSWORD_RESET'
    | 'ACCOUNT_ACCESS:EMAIL_OR_PROFILE'
    | 'KYC_VERIFICATION:SUBMISSION_FAILED'
    | 'KYC_VERIFICATION:PENDING_REVIEW'
    | 'KYC_VERIFICATION:REJECTION_APPEAL'
    | 'BILLING_PAYMENTS:PAYMENT_FAILED'
    | 'BILLING_PAYMENTS:SUBSCRIPTION_NOT_ACTIVE'
    | 'BILLING_PAYMENTS:CREDITS_MISSING'
    | 'BILLING_PAYMENTS:REFUND_OR_INVOICE'
    | 'SCENE_PARTNER:SESSION_ISSUE'
    | 'SCENE_PARTNER:FEEDBACK_OR_AUDIO'
    | 'LUMEN_MATCHMAKING:QUOTA_OR_SCHEDULE'
    | 'LUMEN_MATCHMAKING:MATCH_QUALITY'
    | 'SAFETY_AND_APPEALS:BAN_OR_SUSPENSION_APPEAL'
    | 'SAFETY_AND_APPEALS:THREAT_OR_HARASSMENT'
    | 'SAFETY_AND_APPEALS:ACCOUNT_TAKEOVER'
    | 'SAFETY_AND_APPEALS:URGENT_SAFETY'
    | 'GENERAL_TECHNICAL:APP_BUG'
    | 'GENERAL_TECHNICAL:OTHER_INQUIRY';

export type SupportRoutingPoolKey =
    'pool:account' | 'pool:kyc' | 'pool:billing' | 'pool:scene_partner' | 'pool:lumen' | 'pool:safety' | 'pool:general';

export type ClassificationStatus = 'PENDING' | 'CLASSIFIED' | 'NEEDS_MANUAL_TRIAGE' | 'CONFIRMED';

export type TicketAssignmentStatus = 'UNASSIGNED' | 'ASSIGNED';

export type TicketAssignmentMethod = 'ROUND_ROBIN' | 'MANUAL';

export type SupportMessageVisibility = 'PUBLIC' | 'INTERNAL_NOTE';

export type SupportSenderType = 'USER' | 'ADMIN' | 'SYSTEM';

export type AttachmentScanStatus = 'PENDING' | 'CLEAN' | 'QUARANTINED';

export type SupportActivityType =
    | 'TICKET_CREATED'
    | 'CLASSIFICATION_APPLIED'
    | 'MANUAL_TRIAGE_REQUIRED'
    | 'MANUAL_TRIAGE_CONFIRMED'
    | 'TICKET_ASSIGNED'
    | 'TICKET_REASSIGNED'
    | 'TICKET_UNASSIGNED'
    | 'CAPACITY_OVERRIDDEN'
    | 'STATUS_CHANGED'
    | 'PUBLIC_REPLY_POSTED'
    | 'INTERNAL_NOTE_ADDED'
    | 'PRIORITY_AGED'
    | 'SLA_BREACHED'
    | 'TICKET_RESOLVED'
    | 'TICKET_REOPENED'
    | 'TICKET_CLOSED';

export type AdminSupportQueueView =
    | 'NEEDS_MANUAL_TRIAGE'
    | 'UNASSIGNED'
    | 'ASSIGNED_ACTIVE'
    | 'WAITING_FOR_USER'
    | 'ESCALATED_SAFETY'
    | 'SLA_DUE_OR_BREACHED'
    | 'ALL';

export interface SupportTicketSlaDto {
    firstResponseDueAt: string;
    resolutionDueAt: string;
    firstRespondedAt: string | null;
    slaBreached: boolean;
}

export interface AdminSupportQueueItemDto {
    id: string;
    ticketCode: string;
    subject: string;
    status: TicketStatus;
    priority: TicketPriority;
    category: TicketCategory | null;
    isEscalated: boolean;
    messageCount: number;
    lastMessageAt: string;
    createdAt: string;
    updatedAt: string;
    classificationStatus: ClassificationStatus;
    topic: SupportTopic | null;
    routingPool: SupportRoutingPoolKey | null;
    assignedTo: string | null;
    sla: SupportTicketSlaDto;
}

export type AdminSupportQueueViewCounts = Partial<Record<AdminSupportQueueView, number>>;

export interface PaginatedAdminSupportQueueDto {
    items: AdminSupportQueueItemDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    viewCounts?: AdminSupportQueueViewCounts;
}

export interface AdminSupportRequesterSummaryDto {
    userId: string | null;
    email: string;
    accountStatus: string | null;
}

export interface SupportTicketAssignmentDto {
    status: TicketAssignmentStatus;
    assignedTo: string | null;
    assignedAt: string | null;
    assignmentMethod: TicketAssignmentMethod | null;
    assignedBy: string | null;
    capacityOverridden: boolean;
}

export interface AdminSupportTicketDetailDto {
    id: string;
    ticketCode: string;
    subject: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    category: TicketCategory | null;
    isEscalated: boolean;
    messageCount: number;
    lastMessageAt: string;
    createdAt: string;
    updatedAt: string;
    parentTicketId: string | null;
    relatedEntityRef: { entityType: string; entityId: string } | null;
    resolutionSummary: string | null;
    resolvedAt: string | null;
    reopenedAt: string | null;
    closedAt: string | null;
    sla: SupportTicketSlaDto;
    assignment: SupportTicketAssignmentDto;
    classification: {
        status: ClassificationStatus;
        topic: SupportTopic | null;
        category: TicketCategory | null;
        routingPool: SupportRoutingPoolKey | null;
        confidence: number | null;
        triagedByAdminId: string | null;
        triagedAt: string | null;
    };
    requester: AdminSupportRequesterSummaryDto;
}

export interface SupportAttachmentDto {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    scanStatus: AttachmentScanStatus;
}

export interface SupportMessageDto {
    id: string;
    ticketId: string;
    visibility: SupportMessageVisibility;
    senderType: SupportSenderType;
    senderDisplayAlias: string;
    body: string;
    attachments: SupportAttachmentDto[];
    createdAt: string;
}

export interface SupportTicketActivityDto {
    id: string;
    ticketId: string;
    activityType: SupportActivityType;
    actorType: SupportSenderType;
    summary: string;
    capacityOverridden: boolean;
    createdAt: string;
}

export interface AdminSupportTicketThreadDetailDto {
    ticket: AdminSupportTicketDetailDto;
    messages: SupportMessageDto[];
    activities: SupportTicketActivityDto[];
}

export interface SupportAgentWorkloadSummaryDto {
    adminId: string;
    activeCount: number;
    maxCapacity: number;
    isAvailableForSupport: boolean;
}

export interface SupportOperationalMetricsDto {
    totalTicketCount: number;
    responseTimesByPriorityAndCategory: Array<{
        priority: TicketPriority;
        category: TicketCategory | null;
        firstResponseCount: number;
        averageFirstResponseTimeMs: number | null;
        resolutionCount: number;
        averageResolutionTimeMs: number | null;
    }>;
    slaBreachCount: number;
    activeEscalationCount: number;
    unassignedBacklogCount: number;
    oldestWaitingTicketAgeMs: number | null;
    activeWorkloadByAdmin: Array<{ adminId: string; activeCount: number }>;
    classificationPendingCount: number;
    manualTriageCount: number;
    humanOverrideCount: number;
    reopenedTicketCount: number;
}

export interface SupportTicketLifecycleResultDto {
    ticketId: string;
    status: TicketStatus;
    assignment: SupportTicketAssignmentDto;
    version: number;
    drainPool: SupportRoutingPoolKey | null;
}

export interface ManualSupportTicketAssignmentResultDto {
    ticketId: string;
    assignment: SupportTicketAssignmentDto;
    version: number;
}

export interface ClassifyTicketResultDto {
    ticketId: string;
    classificationStatus: ClassificationStatus;
    topic: SupportTopic | null;
    category: TicketCategory | null;
    routingPool: SupportRoutingPoolKey | null;
    roundRobinPool: SupportRoutingPoolKey | null;
    priority: TicketPriority;
    isEscalated: boolean;
    requiresSupervisorAlert: boolean;
    source: string | null;
}

export interface SupportAttachmentPresignedUrlDto {
    url: string;
    expiresInSeconds: number;
}

export interface AdminSupportQueueQueryParams {
    view?: AdminSupportQueueView;
    slaDueBefore?: string;
    page?: number;
    limit?: number;
}

export interface AdminSupportMetricsQueryParams {
    from: string;
    to: string;
}

export interface ConfirmTriagePayload {
    ticketId: string;
    topic: SupportTopic;
    priority: TicketPriority;
}

export interface AssignSupportTicketPayload {
    ticketId: string;
    assigneeId: string;
    capacityOverridden?: boolean;
    reason?: string;
}

export interface AdminReplyTicketPayload {
    ticketId: string;
    body: string;
    visibility: SupportMessageVisibility;
    attachments?: File[];
}

export interface ResolveSupportTicketPayload {
    ticketId: string;
    resolutionSummary: string;
}

export interface PresignAdminAttachmentParams {
    ticketId: string;
    messageId: string;
    attachmentIndex: number;
}
