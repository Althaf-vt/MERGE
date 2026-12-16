import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import type { AuthUser } from '../types';

const ONBOARDING_FINAL_STEP = 14;

export function isUserFullyOnboarded(user: AuthUser | null | undefined): boolean {
  return Boolean(user?.onboardingCompleted || user?.onboardingStep === ONBOARDING_FINAL_STEP);
}

export function resolveAuthenticatedDestination(
  user: AuthUser | null | undefined,
  requireProfileCompletion: boolean,
): string {
  if (!requireProfileCompletion || isUserFullyOnboarded(user)) {
    return user?.castingDirectorCompleted ? APP_ROUTES.APP.DISCOVERY : APP_ROUTES.APP.PROFILE_LIVE;
  }

  if (user?.kycCompleted) {
    return APP_ROUTES.ONBOARDING.PROFILE;
  }

  return APP_ROUTES.ONBOARDING.KYC;
}
