export const SUPPORT_RATE_LIMITER = 'SUPPORT_RATE_LIMITER';

export interface SupportRateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface ISupportRateLimiter {
  consume(
    scope: string,
    identifier: string,
    maxRequests: number,
    windowSeconds: number,
  ): Promise<SupportRateLimitResult>;
}
