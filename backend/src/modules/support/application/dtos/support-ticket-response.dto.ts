import { FacadeUserStatus } from '../../../users/application/interfaces/user-management-facade.interface';
import {
  AdminSupportQueueView,
  AttachmentScanStatus,
  ClassificationStatus,
  SupportActivityType,
  SupportMessageVisibility,
  SupportRoutingPoolKey,
  SupportSenderType,
  SupportTopic,
  TicketAssignmentMethod,
  TicketAssignmentStatus,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../domain/enums/support.enums';

export interface SupportTicketSummaryResponseDto {
  readonly id: string;
  readonly ticketCode: string;
  readonly subject: string;
  readonly status: TicketStatus;
  readonly priority: TicketPriority;
  readonly category: TicketCategory | null;
  readonly isEscalated: boolean;
  readonly messageCount: number;
  readonly lastMessageAt: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface SupportTicketSlaResponseDto {
  readonly firstResponseDueAt: Date;
  readonly resolutionDueAt: Date;
  readonly firstRespondedAt: Date | null;
  readonly slaBreached: boolean;
}

export interface SupportTicketDetailResponseDto extends SupportTicketSummaryResponseDto {
  readonly description: string;
  readonly parentTicketId: string | null;
  readonly relatedEntityRef: {
    readonly entityType: string;
    readonly entityId: string;
  } | null;
  readonly resolutionSummary: string | null;
  readonly resolvedAt: Date | null;
  readonly reopenedAt: Date | null;
  readonly closedAt: Date | null;
  readonly sla: SupportTicketSlaResponseDto;
}

export interface UserSupportTicketDetailResponseDto {
  readonly ticket: SupportTicketDetailResponseDto;
  readonly messages: SupportMessageResponseDto[];
}

export interface AppealSupportTicketCreatedResponseDto {
  readonly ticket: SupportTicketDetailResponseDto;
  readonly trackingToken: string;
}

export interface AppealSupportTicketDetailResponseDto {
  readonly ticket: SupportTicketDetailResponseDto;
  readonly messages: SupportMessageResponseDto[];
}

export interface PaginatedSupportTicketResponseDto {
  readonly items: SupportTicketSummaryResponseDto[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}

export interface AdminSupportQueueItemResponseDto extends SupportTicketSummaryResponseDto {
  readonly classificationStatus: ClassificationStatus;
  readonly topic: SupportTopic | null;
  readonly routingPool: SupportRoutingPoolKey | null;
  readonly assignedTo: string | null;
  readonly sla: SupportTicketSlaResponseDto;
}

export interface PaginatedAdminSupportQueueResponseDto {
  readonly items: AdminSupportQueueItemResponseDto[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly viewCounts?: Partial<Record<AdminSupportQueueView, number>>;
}

export interface AdminSupportRequesterSummaryResponseDto {
  readonly userId: string | null;
  readonly email: string;
  readonly accountStatus: FacadeUserStatus | null;
}

export interface AdminSupportTicketDataResponseDto extends SupportTicketDetailResponseDto {
  readonly assignment: {
    readonly status: TicketAssignmentStatus;
    readonly assignedTo: string | null;
    readonly assignedAt: Date | null;
    readonly assignmentMethod: TicketAssignmentMethod | null;
    readonly assignedBy: string | null;
    readonly capacityOverridden: boolean;
  };
  readonly classification: {
    readonly status: ClassificationStatus;
    readonly topic: SupportTopic | null;
    readonly category: TicketCategory | null;
    readonly routingPool: SupportRoutingPoolKey | null;
    readonly confidence: number | null;
    readonly triagedByAdminId: string | null;
    readonly triagedAt: Date | null;
  };
}

export interface AdminSupportTicketDetailResponseDto extends AdminSupportTicketDataResponseDto {
  readonly requester: AdminSupportRequesterSummaryResponseDto;
}

export interface AdminSupportTicketThreadDetailResponseDto {
  readonly ticket: AdminSupportTicketDetailResponseDto;
  readonly messages: SupportMessageResponseDto[];
  readonly activities: SupportTicketActivityResponseDto[];
}

export interface SupportAttachmentResponseDto {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly scanStatus: AttachmentScanStatus;
}

export interface SupportMessageResponseDto {
  readonly id: string;
  readonly ticketId: string;
  readonly visibility: SupportMessageVisibility;
  readonly senderType: SupportSenderType;
  readonly senderDisplayAlias: string;
  readonly body: string;
  readonly attachments: SupportAttachmentResponseDto[];
  readonly createdAt: Date;
}

export interface SupportTicketActivityResponseDto {
  readonly id: string;
  readonly ticketId: string;
  readonly activityType: SupportActivityType;
  readonly actorType: SupportSenderType;
  readonly summary: string;
  readonly capacityOverridden: boolean;
  readonly createdAt: Date;
}

export interface SupportAgentWorkloadSummaryResponseDto {
  readonly adminId: string;
  readonly activeCount: number;
  readonly maxCapacity: number;
  readonly isAvailableForSupport: boolean;
}

export interface SupportAgentWorkloadCountResponseDto {
  readonly adminId: string;
  readonly activeCount: number;
}

export interface SupportOperationalResponseTimeMetricDto {
  readonly priority: TicketPriority;
  readonly category: TicketCategory | null;
  readonly firstResponseCount: number;
  readonly averageFirstResponseTimeMs: number | null;
  readonly resolutionCount: number;
  readonly averageResolutionTimeMs: number | null;
}

export interface SupportOperationalWorkloadMetricDto {
  readonly adminId: string;
  readonly activeCount: number;
}

export interface SupportOperationalMetricsResponseDto {
  readonly totalTicketCount: number;
  readonly responseTimesByPriorityAndCategory: SupportOperationalResponseTimeMetricDto[];
  readonly slaBreachCount: number;
  readonly activeEscalationCount: number;
  readonly unassignedBacklogCount: number;
  readonly oldestWaitingTicketAgeMs: number | null;
  readonly activeWorkloadByAdmin: SupportOperationalWorkloadMetricDto[];
  readonly classificationPendingCount: number;
  readonly manualTriageCount: number;
  readonly humanOverrideCount: number;
  readonly reopenedTicketCount: number;
}

export interface SupportAppealOtpVerificationResponseDto {
  readonly verified: boolean;
  readonly appealToken: string | null;
}

export interface SupportAttachmentPresignedUrlResponseDto {
  readonly url: string;
  readonly expiresInSeconds: number;
}
