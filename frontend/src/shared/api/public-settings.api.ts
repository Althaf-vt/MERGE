import { rootApi } from './base-api';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';
import type { ApiResponse } from '../types/api-response.types';
import type { PublicSettingsDto } from '../types/public-settings.types';

export const publicSettingsApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        getPublicSettings: builder.query<PublicSettingsDto | null, void>({
            query: () => ({
                url: API_ENDPOINTS.SETTINGS.PUBLIC,
                method: 'GET',
            }),
            transformResponse: (response: ApiResponse<PublicSettingsDto>) => response.data ?? null,
        }),
    }),
});

export const { useGetPublicSettingsQuery } = publicSettingsApi;
