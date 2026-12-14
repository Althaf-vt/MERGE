export type ConversationStatus = 'ACTIVE' | 'REQUEST' | 'HIDDEN' | 'DECLINED';

export type MessageType = 'TEXT' | 'IMAGE' | 'VIEW_ONCE_IMAGE' | 'CALL_LOG';

export type MessageDeliveryStatus = 'SENT' | 'DELIVERED' | 'READ';

export type ChatInboxTab = 'ACTIVE' | 'REQUESTS' | 'HIDDEN';

export interface ChatPartnerPreviewDto {
    id: string;
    displayName: string;
    profilePhotoUrl: string | null;
    isInteractable: boolean;
    isOnline: boolean;
}

export interface ChatConversationPreviewDto {
    id: string;
    status: ConversationStatus;
    requestInitiatorId: string | null;
    requestRecipientId: string | null;
    isMuted: boolean;
    isHidden: boolean;
    isBlocked: boolean;
    partner: ChatPartnerPreviewDto;
    lastMessageId: string | null;
    lastMessagePreview: string | null;
    lastMessageType: MessageType | null;
    lastMessageSenderId: string | null;
    lastMessageDeliveryStatus: MessageDeliveryStatus | null;
    lastMessageAt: string | null;
    unreadCount: number;
    updatedAt: string;
}

export interface PaginatedChatConversationsDto {
    items: ChatConversationPreviewDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface ChatUnreadCountDto {
    totalUnreadCount: number;
}

export interface GetConversationsQueryParams {
    tab?: ChatInboxTab;
    page?: number;
    limit?: number;
}

export interface EnsureDirectConversationRequest {
    targetUserId: string;
}

export interface BlockChatParticipantRequest {
    conversationId: string;
    reason?: string;
}

export interface ChatMessageResponseDto {
    id: string;
    conversationId: string;
    senderId: string;
    recipientId: string;
    type: MessageType;
    body: string;
    deliveryStatus: MessageDeliveryStatus;
    clientMessageId: string | null;
    mediaUrl: string | null;
    mediaMimeType: string | null;
    mediaSizeBytes: number | null;
    isViewOnce: boolean;
    viewOnceConsumedAt: string | null;
    deliveredAt: string | null;
    readAt: string | null;
    createdAt: string;
}

export interface ChatMediaPresignResponseDto {
    messageId: string;
    mediaUrl: string;
    isViewOnce: boolean;
    consumedAt: string | null;
    expiresInSeconds: number;
}

export interface PaginatedChatMessagesDto {
    items: ChatMessageResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface GetConversationMessagesQueryParams {
    conversationId: string;
    page?: number;
    limit?: number;
}

export interface SendChatImagePayload {
    conversationId: string;
    file: File;
    isViewOnce?: boolean;
    caption?: string;
    clientMessageId?: string;
}

export interface ChatMessageIdentifierParams {
    conversationId: string;
    messageId: string;
}

export interface SendChatMessageSocketPayload {
    conversationId: string;
    body: string;
    clientMessageId?: string;
}

export interface AckMessagesDeliveredSocketPayload {
    messageIds: string[];
}

export interface MarkConversationReadSocketPayload {
    conversationId: string;
}

export interface ChatReceiptUpdatePayload {
    conversationId: string;
    messageIds: string[];
    deliveryStatus: MessageDeliveryStatus;
    updatedAt: string;
}

export interface ChatUnreadUpdatePayload {
    conversationId: string;
    totalUnreadCount: number;
}

export interface ChatConversationUpdatedPayload {
    conversationId: string;
    status: ConversationStatus;
    updatedAt: string;
}

export interface ChatViewOnceConsumedPayload {
    conversationId: string;
    messageId: string;
    consumedBy: string;
    consumedAt: string;
}

export interface ChatPresenceUpdatePayload {
    userId: string;
    isOnline: boolean;
}

export interface ChatSocketErrorPayload {
    code: string;
    message: string;
}

export interface ChatSocketAck<T = undefined> {
    ok: boolean;
    data?: T;
    error?: string;
}

export type CallType = 'AUDIO' | 'VIDEO';

export type CallStatus = 'RINGING' | 'ACTIVE' | 'ENDED' | 'MISSED' | 'DECLINED' | 'FAILED';

export type CallEndReason = 'COMPLETED' | 'DECLINED' | 'MISSED' | 'CANCELLED' | 'FAILED';

export interface IceServerDto {
    urls: string | string[];
    username?: string;
    credential?: string;
}

export interface CallCallerSummaryDto {
    userId: string;
    displayName: string;
    profilePhotoUrl: string | null;
}

export interface CallSessionResponseDto {
    id: string;
    callId: string;
    conversationId: string;
    callerId: string;
    calleeId: string;
    callType: CallType;
    status: CallStatus;
    startedAt: string | null;
    endedAt: string | null;
    durationSeconds: number;
    endReason: CallEndReason | null;
    createdAt: string;
}

export interface InitiateCallSocketPayload {
    conversationId: string;
    callType: CallType;
}

export interface CallActionSocketPayload {
    callId: string;
}

export interface CallSdpSignalSocketPayload {
    callId: string;
    sdp: string;
}

export interface CallIceCandidateSocketPayload {
    callId: string;
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
}

export interface CallRingingPayload {
    callId: string;
    conversationId: string;
    calleeId: string;
    callType: CallType;
    iceServers: IceServerDto[];
}

export interface CallIncomingPayload {
    callId: string;
    conversationId: string;
    callType: CallType;
    callerSummary: CallCallerSummaryDto;
}

export interface CallAcceptedPayload {
    callId: string;
    conversationId: string;
    iceServers: IceServerDto[];
    startedAt: string;
}

export interface CallSdpPayload {
    callId: string;
    fromUserId: string;
    sdp: string;
}

export interface CallIceCandidatePayload {
    callId: string;
    fromUserId: string;
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
}

export interface CallEndedPayload {
    callId: string;
    conversationId: string;
    reason: CallEndReason;
    durationSeconds: number;
    endedAt: string;
}
