export interface NormalizedError {
  message: string;
  stack?: string;
}

export function getErrorMessage(error: unknown, fallback?: string): string {
  if (error instanceof Error) {
    return error.message.trim().length > 0
      ? error.message
      : (fallback ?? 'Unknown error');
  }

  if (typeof error === 'string' && error.trim().length > 0) {
    return error;
  }

  if (fallback !== undefined) {
    return fallback;
  }

  if (
    typeof error === 'number' ||
    typeof error === 'boolean' ||
    typeof error === 'bigint' ||
    typeof error === 'symbol'
  ) {
    return String(error);
  }

  if (typeof error === 'object' && error !== null) {
    const maybeMessage = (error as { message?: unknown }).message;
    if (typeof maybeMessage === 'string' && maybeMessage.trim().length > 0) {
      return maybeMessage;
    }

    try {
      return JSON.stringify(error);
    } catch {
      return 'Unknown error';
    }
  }

  return 'Unknown error';
}

export function getErrorStack(error: unknown): string | undefined {
  return error instanceof Error ? error.stack : undefined;
}

export function normalizeError(
  error: unknown,
  fallbackMessage?: string,
): NormalizedError {
  return {
    message: getErrorMessage(error, fallbackMessage),
    stack: getErrorStack(error),
  };
}
