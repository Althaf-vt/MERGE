import { USER_POLICY } from '../../domain/constants/user.constants';

export function resolveSessionTtlSeconds(sessionTimeoutDays: number, fallbackTtlSeconds: number): number {
  if (!Number.isFinite(sessionTimeoutDays) || sessionTimeoutDays <= 0) {
    return fallbackTtlSeconds;
  }

  return Math.floor(sessionTimeoutDays * USER_POLICY.SECONDS_PER_DAY);
}
