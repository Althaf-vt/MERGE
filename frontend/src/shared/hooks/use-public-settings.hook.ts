import { useEffect } from 'react';
import { useAppSelector } from '../../app/hooks';
import { useGetPublicSettingsQuery } from '../api/public-settings.api';
import { PUBLIC_SETTINGS_DEFAULTS } from '../constants/public-settings.constant';

export interface UsePublicSettingsOptions {
    syncMetadata?: boolean;
}

const INITIAL_DOCUMENT_TITLE = typeof document !== 'undefined' ? document.title : PUBLIC_SETTINGS_DEFAULTS.PLATFORM_NAME;
const INITIAL_FAVICON_HREF =
    (typeof document !== 'undefined'
        ? document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.getAttribute('href')
        : null) || '/favicon.svg';

export const usePublicSettings = (options?: UsePublicSettingsOptions) => {
    const syncMetadata = options?.syncMetadata ?? false;
    const { maintenanceDetected, maintenanceMessageOverride } = useAppSelector((state) => state.publicSettings);

    const { data, isLoading, isFetching, isError, refetch } = useGetPublicSettingsQuery(undefined, {
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });

    useEffect(() => {
        if (!syncMetadata || !data) return;

        const nextTitle = data.platformName?.trim() || INITIAL_DOCUMENT_TITLE;
        if (document.title !== nextTitle) {
            document.title = nextTitle;
        }

        const nextFavicon = data.faviconUrl?.trim() || INITIAL_FAVICON_HREF;
        const existingLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
        if (existingLink && existingLink.getAttribute('href') !== nextFavicon) {
            existingLink.href = nextFavicon;
        }
    }, [syncMetadata, data]);

    const isMaintenanceActive = Boolean(data?.maintenanceMode || maintenanceDetected);
    const maintenanceMessage =
        (data?.maintenanceMode ? data.maintenanceMessage?.trim() : maintenanceMessageOverride) ||
        PUBLIC_SETTINGS_DEFAULTS.MAINTENANCE_MESSAGE;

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
