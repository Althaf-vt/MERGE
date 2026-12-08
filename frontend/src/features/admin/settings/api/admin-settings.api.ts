import { adminRootApi } from '../../auth/api/admin-base-api';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import type {
    AdminSystemSettingsResponseDto,
    UpdateAiFeaturesSettingsPayload,
    UpdateAuthSettingsPayload,
    UpdateGeneralSettingsPayload,
    UpdateModerationSettingsPayload,
    UpdateMonetizationSettingsPayload,
    UpdateNotificationSettingsPayload,
    UpdateSupportSettingsPayload,
} from '../types/admin-settings.types';

export const adminSettingsApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getAdminSystemSettings: builder.query<ApiResponse<AdminSystemSettingsResponseDto>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.BASE,
                method: 'GET',
            }),
            providesTags: ['AdminSettings'],
        }),

        updateGeneralSettings: builder.mutation<
            ApiResponse<AdminSystemSettingsResponseDto>,
            UpdateGeneralSettingsPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.GENERAL,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),

        updateAuthSettings: builder.mutation<ApiResponse<AdminSystemSettingsResponseDto>, UpdateAuthSettingsPayload>({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.AUTHENTICATION,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),

        updateMonetizationSettings: builder.mutation<
            ApiResponse<AdminSystemSettingsResponseDto>,
            UpdateMonetizationSettingsPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.MONETIZATION,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),

        updateAiFeaturesSettings: builder.mutation<
            ApiResponse<AdminSystemSettingsResponseDto>,
            UpdateAiFeaturesSettingsPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.AI_FEATURES,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),

        updateModerationSettings: builder.mutation<
            ApiResponse<AdminSystemSettingsResponseDto>,
            UpdateModerationSettingsPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.MODERATION,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),

        updateSupportSettings: builder.mutation<
            ApiResponse<AdminSystemSettingsResponseDto>,
            UpdateSupportSettingsPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.SUPPORT,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),

        updateNotificationSettings: builder.mutation<
            ApiResponse<AdminSystemSettingsResponseDto>,
            UpdateNotificationSettingsPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.SETTINGS.NOTIFICATIONS,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminSettings'],
        }),
    }),
});

export const {
    useGetAdminSystemSettingsQuery,
    useUpdateGeneralSettingsMutation,
    useUpdateAuthSettingsMutation,
    useUpdateMonetizationSettingsMutation,
    useUpdateAiFeaturesSettingsMutation,
    useUpdateModerationSettingsMutation,
    useUpdateSupportSettingsMutation,
    useUpdateNotificationSettingsMutation,
} = adminSettingsApi;
