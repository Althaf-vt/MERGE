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

export type SupportMessageVisibility = 'PUBLIC';

export type SupportSenderType = 'USER' | 'ADMIN' | 'SYSTEM';

export type AttachmentScanStatus = 'PENDING' | 'CLEAN' | 'QUARANTINED';

export interface SupportRelatedEntityRefDto {
    entityType: string;
    entityId: string;
}

export interface SupportTicketSlaResponseDto {
    firstResponseDueAt: string;
    resolutionDueAt: string;
    firstRespondedAt: string | null;
    slaBreached: boolean;
}

export interface SupportTicketSummaryResponseDto {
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
}

export interface SupportTicketDetailResponseDto extends SupportTicketSummaryResponseDto {
    description: string;
    parentTicketId: string | null;
    relatedEntityRef: SupportRelatedEntityRefDto | null;
    resolutionSummary: string | null;
    resolvedAt: string | null;
    reopenedAt: string | null;
    closedAt: string | null;
    sla: SupportTicketSlaResponseDto;
}

export interface SupportAttachmentResponseDto {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    scanStatus: AttachmentScanStatus;
}

export interface SupportMessageResponseDto {
    id: string;
    ticketId: string;
    visibility: SupportMessageVisibility;
    senderType: SupportSenderType;
    senderDisplayAlias: string;
    body: string;
    attachments: SupportAttachmentResponseDto[];
    createdAt: string;
}

export interface UserSupportTicketDetailResponseDto {
    ticket: SupportTicketDetailResponseDto;
    messages: SupportMessageResponseDto[];
}

export interface AppealSupportTicketCreatedResponseDto {
    ticket: SupportTicketDetailResponseDto;
    trackingToken: string;
}

export interface AppealSupportTicketDetailResponseDto {
    ticket: SupportTicketDetailResponseDto;
    messages: SupportMessageResponseDto[];
}

export interface PaginatedSupportTicketResponseDto {
    items: SupportTicketSummaryResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface SupportAppealOtpVerificationResponseDto {
    verified: boolean;
    appealToken: string | null;
}

export interface SupportAttachmentPresignedUrlResponseDto {
    url: string;
    expiresInSeconds: number;
}

export interface SupportTicketReopenResponseDto {
    ticketId: string;
    status: TicketStatus;
    version: number;
}

export interface SupportTicketListQuery {
    page?: number;
    limit?: number;
}

export interface CreateSupportTicketPayload {
    subject: string;
    description: string;
    hintCategory?: TicketCategory;
    parentTicketId?: string;
    relatedEntityRef?: SupportRelatedEntityRefDto;
    attachments?: File[];
    idempotencyKey: string;
}

export interface ReplySupportTicketPayload {
    ticketId: string;
    body: string;
    attachments?: File[];
}

export interface PresignSupportAttachmentQuery {
    ticketId: string;
    messageId: string;
    attachmentIndex: number;
}

export interface RequestAppealOtpPayload {
    email: string;
}

export interface VerifyAppealOtpPayload {
    email: string;
    otp: string;
    ticketCode?: string;
}

export interface CreateAppealSupportTicketPayload {
    subject: string;
    description: string;
    hintCategory?: TicketCategory;
    parentTicketId?: string;
    relatedEntityRef?: SupportRelatedEntityRefDto;
    email?: string;
    otp?: string;
    appealToken?: string;
    attachments?: File[];
    idempotencyKey: string;
}

export interface GetAppealTicketDetailQuery {
    ticketCode: string;
    trackingToken: string;
}

export interface ReplyAppealTicketPayload {
    ticketCode: string;
    trackingToken: string;
    body: string;
    attachments?: File[];
}

export interface ReopenAppealTicketPayload {
    ticketCode: string;
    trackingToken: string;
}

export interface PresignAppealAttachmentQuery {
    ticketCode: string;
    trackingToken: string;
    messageId: string;
    attachmentIndex: number;
}
