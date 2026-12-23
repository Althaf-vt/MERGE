import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { KNOWLEDGE_ADAPTER_CONSTANTS, KNOWLEDGE_ADAPTER_ERRORS } from '../constants/knowledge-adapters.constant';

export async function runWithBoundedRetry<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  errorPrefix: string,
  externalSignal?: AbortSignal,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= KNOWLEDGE_ADAPTER_CONSTANTS.MAX_PROVIDER_ATTEMPTS; attempt += 1) {
    if (externalSignal?.aborted) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_ADAPTER_ERRORS.REQUEST_ABORTED);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = (): void => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      return await operation(controller.signal);
    } catch (error: unknown) {
      lastError = error;
      if (externalSignal?.aborted) {
        throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_ADAPTER_ERRORS.REQUEST_ABORTED);
      }
      if (attempt < KNOWLEDGE_ADAPTER_CONSTANTS.MAX_PROVIDER_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, KNOWLEDGE_ADAPTER_CONSTANTS.RETRY_BASE_DELAY_MS * attempt));
      }
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, `${errorPrefix} ${getErrorMessage(lastError)}`);
}
