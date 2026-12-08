import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { useGetPublicSettingsQuery } from '../api/public-settings.api';
import { PUBLIC_SETTINGS_DEFAULTS } from '../constants/public-settings.constant';
import { clearRuntimeMaintenance } from '../slices/public-settings.slice';

export const usePublicSettings = () => {
    const dispatch = useAppDispatch();
    const { maintenanceDetected, maintenanceMessageOverride } = useAppSelector((state) => state.publicSettings);

    const { data, isLoading, isFetching, isError, refetch } = useGetPublicSettingsQuery(undefined, {
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });

    useEffect(() => {
        if (data && !data.maintenanceMode && maintenanceDetected) {
            dispatch(clearRuntimeMaintenance());
        }
    }, [data, maintenanceDetected, dispatch]);

    useEffect(() => {
        const nextTitle = data?.platformName?.trim();
        if (nextTitle) {
            document.title = nextTitle;
        }

        const nextFavicon = data?.faviconUrl?.trim();
        if (nextFavicon) {
            const existingLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
            if (existingLink) {
                existingLink.href = nextFavicon;
            }
        }
    }, [data?.platformName, data?.faviconUrl]);

    const isMaintenanceActive = Boolean(data?.maintenanceMode || maintenanceDetected);
    const maintenanceMessage =
        data?.maintenanceMessage?.trim() || maintenanceMessageOverride || PUBLIC_SETTINGS_DEFAULTS.MAINTENANCE_MESSAGE;

    return {
        publicSettings: data ?? null,
        isLoading,
        isFetching,
        isError,
        isMaintenanceActive,
        maintenanceMessage,
        refetchPublicSettings: refetch,
    };
};
