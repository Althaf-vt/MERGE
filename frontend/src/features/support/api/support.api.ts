import { rootApi } from '../../../shared/api/base-api';
import { API_ENDPOINTS } from '../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../shared/types/api-response.types';
import { SUPPORT_HEADERS } from '../constants/support.constants';
import type {
    AppealSupportTicketCreatedResponseDto,
    AppealSupportTicketDetailResponseDto,
    CreateAppealSupportTicketPayload,
    CreateSupportTicketPayload,
    GetAppealTicketDetailQuery,
    PaginatedSupportTicketResponseDto,
    PresignAppealAttachmentQuery,
    PresignSupportAttachmentQuery,
    ReplyAppealTicketPayload,
    ReplySupportTicketPayload,
    ReopenAppealTicketPayload,
    RequestAppealOtpPayload,
    SupportAppealOtpVerificationResponseDto,
    SupportAttachmentPresignedUrlResponseDto,
    SupportMessageResponseDto,
    SupportTicketDetailResponseDto,
    SupportTicketListQuery,
    SupportTicketReopenResponseDto,
    UserSupportTicketDetailResponseDto,
    VerifyAppealOtpPayload,
} from '../types/support.types';

const appendAttachments = (formData: FormData, attachments?: File[]) => {
    if (!attachments?.length) {
        return;
    }
    for (const file of attachments) {
        formData.append('attachments', file);
    }
};

const buildCreateTicketFormData = (
    payload: CreateSupportTicketPayload | CreateAppealSupportTicketPayload,
): FormData => {
    const formData = new FormData();
    formData.append('subject', payload.subject);
    formData.append('description', payload.description);

    if (payload.hintCategory) {
        formData.append('hintCategory', payload.hintCategory);
    }
    if (payload.parentTicketId) {
        formData.append('parentTicketId', payload.parentTicketId);
    }
    if (payload.relatedEntityRef) {
        formData.append('relatedEntityRef[entityType]', payload.relatedEntityRef.entityType);
        formData.append('relatedEntityRef[entityId]', payload.relatedEntityRef.entityId);
    }

    if ('email' in payload && payload.email) {
        formData.append('email', payload.email);
    }
    if ('otp' in payload && payload.otp) {
        formData.append('otp', payload.otp);
    }
    if ('appealToken' in payload && payload.appealToken) {
        formData.append('appealToken', payload.appealToken);
    }

    appendAttachments(formData, payload.attachments);
    return formData;
};

const buildReplyFormData = (body: string, attachments?: File[]): FormData => {
    const formData = new FormData();
    formData.append('body', body);
    appendAttachments(formData, attachments);
    return formData;
};

export const supportApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        getUserSupportTickets: builder.query<
            ApiResponse<PaginatedSupportTicketResponseDto>,
            SupportTicketListQuery | void
        >({
            query: (query) => ({
                url: API_ENDPOINTS.SUPPORT.TICKETS,
                method: 'GET',
                params: query ?? undefined,
            }),
            providesTags: ['Support'],
        }),

        createUserSupportTicket: builder.mutation<
            ApiResponse<SupportTicketDetailResponseDto>,
            CreateSupportTicketPayload
        >({
            query: (payload) => ({
                url: API_ENDPOINTS.SUPPORT.TICKETS,
                method: 'POST',
                headers: {
                    [SUPPORT_HEADERS.IDEMPOTENCY_KEY]: payload.idempotencyKey,
                },
                body: buildCreateTicketFormData(payload),
            }),
            invalidatesTags: ['Support'],
        }),

        getUserSupportTicketDetail: builder.query<ApiResponse<UserSupportTicketDetailResponseDto>, string>({
            query: (ticketId) => ({
                url: API_ENDPOINTS.SUPPORT.TICKET_BY_ID(ticketId),
                method: 'GET',
            }),
            providesTags: (_result, _error, ticketId) => [{ type: 'Support', id: ticketId }],
        }),

        replyUserSupportTicket: builder.mutation<ApiResponse<SupportMessageResponseDto>, ReplySupportTicketPayload>({
            query: ({ ticketId, body, attachments }) => ({
                url: API_ENDPOINTS.SUPPORT.TICKET_MESSAGES(ticketId),
                method: 'POST',
                body: buildReplyFormData(body, attachments),
            }),
            invalidatesTags: (_result, _error, { ticketId }) => ['Support', { type: 'Support', id: ticketId }],
        }),

        reopenUserSupportTicket: builder.mutation<ApiResponse<SupportTicketReopenResponseDto>, string>({
            query: (ticketId) => ({
                url: API_ENDPOINTS.SUPPORT.TICKET_REOPEN(ticketId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, ticketId) => ['Support', { type: 'Support', id: ticketId }],
        }),

        presignUserSupportAttachment: builder.query<
            ApiResponse<SupportAttachmentPresignedUrlResponseDto>,
            PresignSupportAttachmentQuery
        >({
            query: ({ ticketId, messageId, attachmentIndex }) => ({
                url: API_ENDPOINTS.SUPPORT.ATTACHMENT_PRESIGN(ticketId, messageId, attachmentIndex),
                method: 'GET',
            }),
        }),

        requestAppealOtp: builder.mutation<ApiResponse<undefined>, RequestAppealOtpPayload>({
            query: (body) => ({
                url: API_ENDPOINTS.SUPPORT_APPEALS.OTP_REQUEST,
                method: 'POST',
                body,
            }),
        }),

        verifyAppealOtp: builder.mutation<ApiResponse<SupportAppealOtpVerificationResponseDto>, VerifyAppealOtpPayload>(
            {
                query: (body) => ({
                    url: API_ENDPOINTS.SUPPORT_APPEALS.OTP_VERIFY,
                    method: 'POST',
                    body,
                }),
            },
        ),

        createAppealSupportTicket: builder.mutation<
            ApiResponse<AppealSupportTicketCreatedResponseDto>,
            CreateAppealSupportTicketPayload
        >({
            query: (payload) => ({
                url: API_ENDPOINTS.SUPPORT_APPEALS.TICKETS,
                method: 'POST',
                headers: {
                    [SUPPORT_HEADERS.IDEMPOTENCY_KEY]: payload.idempotencyKey,
                },
                body: buildCreateTicketFormData(payload),
            }),
        }),

        getAppealSupportTicketDetail: builder.query<
            ApiResponse<AppealSupportTicketDetailResponseDto>,
            GetAppealTicketDetailQuery
        >({
            query: ({ ticketCode, trackingToken }) => ({
                url: API_ENDPOINTS.SUPPORT_APPEALS.TICKET_BY_CODE(ticketCode),
                method: 'GET',
                headers: {
                    [SUPPORT_HEADERS.APPEAL_TOKEN]: trackingToken,
                },
            }),
            providesTags: (_result, _error, { ticketCode }) => [{ type: 'Support', id: `appeal:${ticketCode}` }],
        }),

        replyAppealSupportTicket: builder.mutation<ApiResponse<SupportMessageResponseDto>, ReplyAppealTicketPayload>({
            query: ({ ticketCode, trackingToken, body, attachments }) => ({
                url: API_ENDPOINTS.SUPPORT_APPEALS.TICKET_MESSAGES(ticketCode),
                method: 'POST',
                headers: {
                    [SUPPORT_HEADERS.APPEAL_TOKEN]: trackingToken,
                },
                body: buildReplyFormData(body, attachments),
            }),
            invalidatesTags: (_result, _error, { ticketCode }) => [{ type: 'Support', id: `appeal:${ticketCode}` }],
        }),

        reopenAppealSupportTicket: builder.mutation<
            ApiResponse<SupportTicketReopenResponseDto>,
            ReopenAppealTicketPayload
        >({
            query: ({ ticketCode, trackingToken }) => ({
                url: API_ENDPOINTS.SUPPORT_APPEALS.TICKET_REOPEN(ticketCode),
                method: 'POST',
                headers: {
                    [SUPPORT_HEADERS.APPEAL_TOKEN]: trackingToken,
                },
            }),
            invalidatesTags: (_result, _error, { ticketCode }) => [{ type: 'Support', id: `appeal:${ticketCode}` }],
        }),

        presignAppealSupportAttachment: builder.query<
            ApiResponse<SupportAttachmentPresignedUrlResponseDto>,
            PresignAppealAttachmentQuery
        >({
            query: ({ ticketCode, trackingToken, messageId, attachmentIndex }) => ({
                url: API_ENDPOINTS.SUPPORT_APPEALS.ATTACHMENT_PRESIGN(ticketCode, messageId, attachmentIndex),
                method: 'GET',
                headers: {
                    [SUPPORT_HEADERS.APPEAL_TOKEN]: trackingToken,
                },
            }),
        }),
    }),
    overrideExisting: false,
});

export const {
    useGetUserSupportTicketsQuery,
    useCreateUserSupportTicketMutation,
    useGetUserSupportTicketDetailQuery,
    useReplyUserSupportTicketMutation,
    useReopenUserSupportTicketMutation,
    useLazyPresignUserSupportAttachmentQuery,
    useRequestAppealOtpMutation,
    useVerifyAppealOtpMutation,
    useCreateAppealSupportTicketMutation,
    useGetAppealSupportTicketDetailQuery,
    useReplyAppealSupportTicketMutation,
    useReopenAppealSupportTicketMutation,
    useLazyPresignAppealSupportAttachmentQuery,
} = supportApi;
