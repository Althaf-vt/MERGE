import { adminRootApi } from '../../auth/api/admin-base-api';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import type {
    AdminReplyTicketPayload,
    AdminSupportMetricsQueryParams,
    AdminSupportQueueQueryParams,
    AdminSupportTicketThreadDetailDto,
    AssignSupportTicketPayload,
    ClassifyTicketResultDto,
    ConfirmTriagePayload,
    ManualSupportTicketAssignmentResultDto,
    PaginatedAdminSupportQueueDto,
    PresignAdminAttachmentParams,
    ResolveSupportTicketPayload,
    SupportAgentWorkloadSummaryDto,
    SupportAttachmentPresignedUrlDto,
    SupportMessageDto,
    SupportOperationalMetricsDto,
    SupportTicketLifecycleResultDto,
} from '../types/admin-support.types';

export const adminSupportApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getAdminSupportQueue: builder.query<ApiResponse<PaginatedAdminSupportQueueDto>, AdminSupportQueueQueryParams>({
            query: (params) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKETS,
                method: 'GET',
                params,
            }),
            providesTags: ['AdminSupportQueue'],
        }),

        getAdminSupportWorkload: builder.query<ApiResponse<SupportAgentWorkloadSummaryDto[]>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.WORKLOAD,
                method: 'GET',
            }),
            providesTags: ['AdminSupportWorkload'],
        }),

        getAdminSupportMetrics: builder.query<
            ApiResponse<SupportOperationalMetricsDto>,
            AdminSupportMetricsQueryParams
        >({
            query: (params) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.METRICS,
                method: 'GET',
                params,
            }),
            providesTags: ['AdminSupportMetrics'],
        }),

        getAdminSupportTicketDetail: builder.query<ApiResponse<AdminSupportTicketThreadDetailDto>, string>({
            query: (ticketId) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_BY_ID(ticketId),
                method: 'GET',
            }),
            providesTags: (_result, _error, ticketId) => [{ type: 'AdminSupportTicket', id: ticketId }],
        }),

        confirmSupportTicketTriage: builder.mutation<ApiResponse<ClassifyTicketResultDto>, ConfirmTriagePayload>({
            query: ({ ticketId, topic, priority }) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_TRIAGE(ticketId),
                method: 'POST',
                body: { topic, priority },
            }),
            invalidatesTags: (_result, _error, { ticketId }) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportWorkload',
                'AdminSupportMetrics',
            ],
        }),

        replyToSupportTicket: builder.mutation<ApiResponse<SupportMessageDto>, AdminReplyTicketPayload>({
            query: ({ ticketId, body, visibility, attachments }) => {
                const formData = new FormData();
                formData.append('body', body);
                formData.append('visibility', visibility);
                if (attachments) {
                    attachments.forEach((file) => {
                        formData.append('attachments', file);
                    });
                }
                return {
                    url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_MESSAGES(ticketId),
                    method: 'POST',
                    body: formData,
                };
            },
            invalidatesTags: (_result, _error, { ticketId }) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportMetrics',
            ],
        }),

        requestSupportTicketInfo: builder.mutation<ApiResponse<SupportTicketLifecycleResultDto>, string>({
            query: (ticketId) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_REQUEST_INFO(ticketId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, ticketId) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportWorkload',
                'AdminSupportMetrics',
            ],
        }),

        markSupportTicketWaitingInternal: builder.mutation<ApiResponse<SupportTicketLifecycleResultDto>, string>({
            query: (ticketId) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_WAITING_INTERNAL(ticketId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, ticketId) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportWorkload',
            ],
        }),

        resolveSupportTicket: builder.mutation<
            ApiResponse<SupportTicketLifecycleResultDto>,
            ResolveSupportTicketPayload
        >({
            query: ({ ticketId, resolutionSummary }) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_RESOLVE(ticketId),
                method: 'POST',
                body: { resolutionSummary },
            }),
            invalidatesTags: (_result, _error, { ticketId }) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportWorkload',
                'AdminSupportMetrics',
            ],
        }),

        assignSupportTicket: builder.mutation<
            ApiResponse<ManualSupportTicketAssignmentResultDto>,
            AssignSupportTicketPayload
        >({
            query: ({ ticketId, assigneeId, capacityOverridden, reason }) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_ASSIGN(ticketId),
                method: 'POST',
                body: { assigneeId, capacityOverridden, reason },
            }),
            invalidatesTags: (_result, _error, { ticketId }) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportWorkload',
                'AdminSupportMetrics',
            ],
        }),

        releaseSupportTicket: builder.mutation<ApiResponse<SupportTicketLifecycleResultDto>, string>({
            query: (ticketId) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.TICKET_RELEASE(ticketId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, ticketId) => [
                { type: 'AdminSupportTicket', id: ticketId },
                'AdminSupportQueue',
                'AdminSupportWorkload',
                'AdminSupportMetrics',
            ],
        }),

        presignAdminSupportAttachment: builder.mutation<
            ApiResponse<SupportAttachmentPresignedUrlDto>,
            PresignAdminAttachmentParams
        >({
            query: ({ ticketId, messageId, attachmentIndex }) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.ATTACHMENT_PRESIGN(ticketId, messageId, attachmentIndex),
                method: 'GET',
            }),
        }),

        replaySupportAssignmentAudit: builder.mutation<ApiResponse<void>, { activityId: string; ticketId: string }>({
            query: ({ activityId }) => ({
                url: API_ENDPOINTS.ADMIN.SUPPORT.REPLAY_ASSIGNMENT_AUDIT(activityId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, { ticketId }) => [{ type: 'AdminSupportTicket', id: ticketId }],
        }),
    }),
});

export const {
    useGetAdminSupportQueueQuery,
    useGetAdminSupportWorkloadQuery,
    useGetAdminSupportMetricsQuery,
    useGetAdminSupportTicketDetailQuery,
    useConfirmSupportTicketTriageMutation,
    useReplyToSupportTicketMutation,
    useRequestSupportTicketInfoMutation,
    useMarkSupportTicketWaitingInternalMutation,
    useResolveSupportTicketMutation,
    useAssignSupportTicketMutation,
    useReleaseSupportTicketMutation,
    usePresignAdminSupportAttachmentMutation,
    useReplaySupportAssignmentAuditMutation,
} = adminSupportApi;
