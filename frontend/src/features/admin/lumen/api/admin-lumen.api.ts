import { adminRootApi } from '../../auth/api/admin-base-api';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import type {
    AdminLumenActivityResponseDto,
    AdminLumenAnalyticsResponseDto,
    AdminLumenRecommendationsResponseDto,
    AdminTriggerLumenResponseDto,
    GetAdminLumenActivityQuery,
    GetAdminLumenRecommendationsQuery,
} from '../types/admin-lumen.types';

export const adminLumenApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getAdminLumenRecommendations: builder.query<
            ApiResponse<AdminLumenRecommendationsResponseDto>,
            GetAdminLumenRecommendationsQuery | void
        >({
            query: (query) => ({
                url: API_ENDPOINTS.ADMIN.LUMEN.RECOMMENDATIONS,
                method: 'GET',
                params: query ?? undefined,
            }),
            providesTags: ['AdminLumen'],
        }),

        getAdminLumenActivity: builder.query<
            ApiResponse<AdminLumenActivityResponseDto>,
            GetAdminLumenActivityQuery | void
        >({
            query: (query) => ({
                url: API_ENDPOINTS.ADMIN.LUMEN.ACTIVITY,
                method: 'GET',
                params: query ?? undefined,
            }),
            providesTags: ['AdminLumen'],
        }),

        getAdminLumenAnalytics: builder.query<ApiResponse<AdminLumenAnalyticsResponseDto>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.LUMEN.ANALYTICS,
                method: 'GET',
            }),
            providesTags: ['AdminLumen'],
        }),

        triggerAdminLumenForUser: builder.mutation<ApiResponse<AdminTriggerLumenResponseDto>, string>({
            query: (userId) => ({
                url: API_ENDPOINTS.ADMIN.LUMEN.TRIGGER_USER(userId),
                method: 'POST',
            }),
            invalidatesTags: ['AdminLumen'],
        }),
    }),
});

export const {
    useGetAdminLumenRecommendationsQuery,
    useGetAdminLumenActivityQuery,
    useGetAdminLumenAnalyticsQuery,
    useTriggerAdminLumenForUserMutation,
} = adminLumenApi;
