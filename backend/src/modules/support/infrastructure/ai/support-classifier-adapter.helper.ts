import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { SUPPORT_CLASSIFICATION_POLICY } from '../../domain/constants/support-classification.constant';
import { SupportTopic } from '../../domain/enums/support.enums';
import { TicketClassifierRequest } from '../../domain/interfaces/support-classification.types';

export function buildTicketClassifierInput(request: TicketClassifierRequest): string {
  const hint = request.hintCategory ?? 'NONE';
  return [
    `Channel: ${request.submissionChannel}`,
    `User Hint Category (non-authoritative): ${hint}`,
    `Subject: ${request.sanitizedSubject}`,
    `Description: ${request.sanitizedDescription}`,
  ].join('\n');
}

export function parseSupportTopic(raw: string): SupportTopic | null {
  for (const candidate of Object.values(SupportTopic)) {
    if (String(candidate) === raw) {
      return candidate;
    }
  }
  return null;
}

export function clampClassifierScore(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export async function retryOnTransientAiError<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  const maxAttempts = SUPPORT_CLASSIFICATION_POLICY.MAX_RETRY_ATTEMPTS;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error: unknown) {
      lastError = error;
      const message = getErrorMessage(error).toLowerCase();
      const isTransient =
        message.includes('429') ||
        message.includes('503') ||
        message.includes('rate') ||
        message.includes('timeout') ||
        message.includes('network');
      if (!isTransient || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = SUPPORT_CLASSIFICATION_POLICY.RETRY_BASE_DELAY_MS * attempt;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}
