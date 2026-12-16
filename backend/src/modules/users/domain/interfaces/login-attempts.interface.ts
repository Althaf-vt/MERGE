export const LOGIN_ATTEMPTS_SERVICE = Symbol('LOGIN_ATTEMPTS_SERVICE');

export interface LoginAttemptFailureResult {
  attempts: number;
  isLocked: boolean;
  remainingLockSeconds: number;
}

export interface ILoginAttemptsService {
  getLockRemainingSeconds(email: string): Promise<number>;
  recordFailure(
    email: string,
    maxFailedAttempts: number,
    lockoutDurationSeconds: number,
  ): Promise<LoginAttemptFailureResult>;
  clearAttempts(email: string): Promise<void>;
}
