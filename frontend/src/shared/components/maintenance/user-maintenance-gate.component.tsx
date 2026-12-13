import { Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { AuthLoadingScreen } from '../../../features/auth/components/auth-loading-screen.component';
import { APP_ROUTES } from '../../constants/app-routes.constant';
import { usePublicSettings } from '../../hooks/use-public-settings.hook';
import { MaintenancePage } from './maintenance-page.component';

export const UserMaintenanceGate = () => {
    const { pathname } = useLocation();
    const { isInitializing } = useAppSelector((state) => state.auth);
    const { publicSettings, isLoading, isFetching, isMaintenanceActive, maintenanceMessage, refetchPublicSettings } =
        usePublicSettings({ syncMetadata: true });
    const isAppealBypassRoute = pathname === APP_ROUTES.SUPPORT.APPEAL;

    if (isInitializing || (isLoading && !publicSettings)) {
        return <AuthLoadingScreen />;
    }

    if (isMaintenanceActive && !isAppealBypassRoute) {
        return (
            <MaintenancePage
                publicSettings={publicSettings}
                maintenanceMessage={maintenanceMessage}
                isCheckingStatus={isFetching}
                onRetryStatus={() => void refetchPublicSettings()}
            />
        );
    }

    return <Outlet />;
};
