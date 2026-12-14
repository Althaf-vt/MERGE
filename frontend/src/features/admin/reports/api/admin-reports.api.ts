import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import type { ReportSummaryResponseDto } from '../../../reports/types/report.types';
import { adminRootApi } from '../../auth/api/admin-base-api';
import type {
    AdminReportDetailResponseDto,
    AdminReportQueueResponseDto,
    GetAdminReportsQueryParams,
    ResolveReportPayload,
    ResolveReportResponseDto,
} from '../types/admin-reports.types';

const adminReportsEnhancedApi = adminRootApi.enhanceEndpoints({
    addTagTypes: ['AdminReportQueue', 'AdminReportDetail'],
});

export const adminReportsApi = adminReportsEnhancedApi.injectEndpoints({
    endpoints: (builder) => ({
        getAdminReportsQueue: builder.query<
            ApiResponse<AdminReportQueueResponseDto>,
            GetAdminReportsQueryParams | void
        >({
            query: (params) => ({
                url: API_ENDPOINTS.ADMIN.REPORTS.BASE,
                method: 'GET',
                params: params ?? undefined,
            }),
            providesTags: ['AdminReportQueue'],
        }),

        getAdminReportDetail: builder.query<ApiResponse<AdminReportDetailResponseDto>, string>({
            query: (reportId) => ({
                url: API_ENDPOINTS.ADMIN.REPORTS.BY_ID(reportId),
                method: 'GET',
            }),
            providesTags: (_result, _error, reportId) => [{ type: 'AdminReportDetail', id: reportId }],
        }),

        claimAdminReport: builder.mutation<ApiResponse<ReportSummaryResponseDto>, string>({
            query: (reportId) => ({
                url: API_ENDPOINTS.ADMIN.REPORTS.CLAIM(reportId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, reportId) => [
                'AdminReportQueue',
                { type: 'AdminReportDetail', id: reportId },
            ],
        }),

        releaseAdminReportClaim: builder.mutation<ApiResponse<ReportSummaryResponseDto>, string>({
            query: (reportId) => ({
                url: API_ENDPOINTS.ADMIN.REPORTS.RELEASE(reportId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, reportId) => [
                'AdminReportQueue',
                { type: 'AdminReportDetail', id: reportId },
            ],
        }),

        takeoverAdminReportClaim: builder.mutation<ApiResponse<ReportSummaryResponseDto>, string>({
            query: (reportId) => ({
                url: API_ENDPOINTS.ADMIN.REPORTS.TAKEOVER(reportId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, reportId) => [
                'AdminReportQueue',
                { type: 'AdminReportDetail', id: reportId },
            ],
        }),

        resolveAdminReport: builder.mutation<
            ApiResponse<ResolveReportResponseDto>,
            { reportId: string; payload: ResolveReportPayload }
        >({
            query: ({ reportId, payload }) => ({
                url: API_ENDPOINTS.ADMIN.REPORTS.RESOLVE(reportId),
                method: 'POST',
                body: payload,
            }),
            invalidatesTags: (result, _error, { reportId }) => [
                'AdminReportQueue',
                { type: 'AdminReportDetail', id: reportId },
                ...(result?.data?.bulkClosedReportIds ?? []).map((closedId) => ({
                    type: 'AdminReportDetail' as const,
                    id: closedId,
                })),
            ],
        }),
    }),
});

export const {
    useGetAdminReportsQueueQuery,
    useGetAdminReportDetailQuery,
    useClaimAdminReportMutation,
    useReleaseAdminReportClaimMutation,
    useTakeoverAdminReportClaimMutation,
    useResolveAdminReportMutation,
} = adminReportsApi;
