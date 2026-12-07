export const SHARED_VALIDATION_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const HTTP_URL_ALLOWED_PROTOCOLS: readonly string[] = [
  'http:',
  'https:',
];
