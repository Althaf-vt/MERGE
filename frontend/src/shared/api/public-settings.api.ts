import { rootApi } from './base-api';
import type { RootState } from '../../app/store';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';
import { clearRuntimeMaintenance } from '../slices/public-settings.slice';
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
            async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
                const { maintenanceRevision } = (getState() as RootState).publicSettings;
                const result = await queryFulfilled.catch(() => undefined);
                const current = (getState() as RootState).publicSettings;
                if (
                    result?.data?.maintenanceMode === false &&
                    current.maintenanceDetected &&
                    current.maintenanceRevision === maintenanceRevision
                ) {
                    dispatch(clearRuntimeMaintenance());
                }
            },
        }),
    }),
});

export const { useGetPublicSettingsQuery } = publicSettingsApi;
