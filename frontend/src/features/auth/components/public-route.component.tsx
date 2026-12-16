import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { resolveAuthenticatedDestination } from '../utils/auth-navigation.util';
import { AuthLoadingScreen } from './auth-loading-screen.component';

export const PublicRoute = () => {
    const { isAuthenticated, isInitializing, user } = useAppSelector((state) => state.auth);
    const { publicSettings, isLoading } = usePublicSettings();

    // Prevent flash of login screen while silent session restoration or initial settings lookup is running
    if (isInitializing || (isAuthenticated && isLoading && !publicSettings)) {
        return <AuthLoadingScreen />;
    }

    // If already authenticated, redirect using the active profile-completion policy
    if (isAuthenticated) {
        const requireProfileCompletion = publicSettings?.requireProfileCompletion ?? true;
        return <Navigate to={resolveAuthenticatedDestination(user, requireProfileCompletion)} replace />;
    }

    // Not authenticated, render the login/register forms
    return <Outlet />;
};
