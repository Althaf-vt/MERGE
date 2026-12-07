import { HTTP_URL_ALLOWED_PROTOCOLS } from '../constants/shared-validation.constant';

export const isHttpUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return HTTP_URL_ALLOWED_PROTOCOLS.includes(parsed.protocol);
  } catch {
    return false;
  }
};
