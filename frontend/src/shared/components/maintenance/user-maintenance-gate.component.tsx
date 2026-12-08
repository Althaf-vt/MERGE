import { Outlet } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { AuthLoadingScreen } from '../../../features/auth/components/auth-loading-screen.component';
import { usePublicSettings } from '../../hooks/use-public-settings.hook';
import { MaintenancePage } from './maintenance-page.component';

export const UserMaintenanceGate = () => {
    const { isInitializing } = useAppSelector((state) => state.auth);
    const { publicSettings, isLoading, isFetching, isMaintenanceActive, maintenanceMessage, refetchPublicSettings } =
        usePublicSettings({ syncMetadata: true });

    if (isInitializing || (isLoading && !publicSettings)) {
        return <AuthLoadingScreen />;
    }

    if (isMaintenanceActive) {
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
