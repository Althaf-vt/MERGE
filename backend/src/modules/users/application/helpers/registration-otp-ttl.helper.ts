import { USER_POLICY } from '../../domain/constants/user.constants';

/**
 * Converts verificationLinkExpiryHours to seconds, falling back to
 * USER_POLICY.REGISTRATION_OTP_TTL_SECONDS when the policy value is invalid.
 */
export function resolveRegistrationOtpTtlSeconds(verificationLinkExpiryHours: number): number {
  if (!Number.isFinite(verificationLinkExpiryHours) || verificationLinkExpiryHours <= 0) {
    return USER_POLICY.REGISTRATION_OTP_TTL_SECONDS;
  }

  return Math.floor(verificationLinkExpiryHours * USER_POLICY.SECONDS_PER_HOUR);
}
