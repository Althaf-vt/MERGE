export const CHAT_RATE_LIMITER = 'CHAT_RATE_LIMITER';

export interface ChatRateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface IChatRateLimiter {
  consume(scope: string, identifier: string, maxRequests: number, windowSeconds: number): Promise<ChatRateLimitResult>;
}
