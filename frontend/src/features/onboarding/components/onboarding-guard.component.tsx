import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { isUserFullyOnboarded } from '../../auth/utils/auth-navigation.util';

export const OnboardingGuard = () => {
    const { user } = useAppSelector((state) => state.auth);

    // Preserve step-based onboarding when required, while still allowing voluntary onboarding
    // until the user reaches full completion
    if (isUserFullyOnboarded(user)) {
        return <Navigate to={APP_ROUTES.APP.PROFILE_LIVE} replace />;
    }

    return <Outlet />;
};
