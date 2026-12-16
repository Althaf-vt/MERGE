import { Outlet, useMatch, useOutletContext } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { AuthLoadingScreen } from '../../../features/auth/components/auth-loading-screen.component';
import { APP_ROUTES } from '../../constants/app-routes.constant';
import { usePublicSettings } from '../../hooks/use-public-settings.hook';
import { MaintenancePage } from './maintenance-page.component';

export const UserMaintenanceGate = () => {
    const appealRoute = useMatch(APP_ROUTES.SUPPORT.APPEAL);
    const sessionRecoveryFailed = useOutletContext<boolean>();
    const { isInitializing } = useAppSelector((state) => state.auth);
    const { publicSettings, isLoading, isFetching, isMaintenanceActive, maintenanceMessage, refetchPublicSettings } =
        usePublicSettings({ syncMetadata: true });
    if (appealRoute) return <Outlet />;

    if (isMaintenanceActive || sessionRecoveryFailed) {
        return (
            <MaintenancePage
                publicSettings={publicSettings}
                maintenanceMessage={maintenanceMessage}
                isRecoveringSession={!isMaintenanceActive && sessionRecoveryFailed}
                isCheckingStatus={isFetching}
                onRetryStatus={() => void refetchPublicSettings()}
            />
        );
    }

    if (isInitializing || (isLoading && !publicSettings)) {
        return <AuthLoadingScreen />;
    }

    return <Outlet />;
};
