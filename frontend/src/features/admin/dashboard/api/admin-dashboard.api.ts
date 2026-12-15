import { adminRootApi } from '../../auth/api/admin-base-api';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import type {
    AdminDashboardFilterQuery,
    AdminDashboardOverviewResponseDto,
    AdminRevenueMetricsResponseDto,
} from '../types/admin-dashboard.types';

export const adminDashboardApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getAdminDashboardOverview: builder.query<
            ApiResponse<AdminDashboardOverviewResponseDto>,
            AdminDashboardFilterQuery | void
        >({
            query: (filter) => ({
                url: API_ENDPOINTS.ADMIN.DASHBOARD.OVERVIEW,
                method: 'GET',
                params: filter ?? undefined,
            }),
            providesTags: ['AdminDashboard'],
        }),

        getAdminRevenueMetrics: builder.query<
            ApiResponse<AdminRevenueMetricsResponseDto>,
            AdminDashboardFilterQuery | void
        >({
            query: (filter) => ({
                url: API_ENDPOINTS.ADMIN.DASHBOARD.REVENUE,
                method: 'GET',
                params: filter ?? undefined,
            }),
            providesTags: ['AdminDashboard'],
        }),
    }),
});

export const { useGetAdminDashboardOverviewQuery, useGetAdminRevenueMetricsQuery } = adminDashboardApi;
