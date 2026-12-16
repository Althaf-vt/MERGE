export const USER_OTP_EMAIL = {
  DEFAULT_EXPIRY_MINUTES: 10,
  SECONDS_PER_HOUR: 3_600,
  SECONDS_PER_MINUTE: 60,
  SUBJECT: (appName: string) => `Your ${appName} Verification Code`,
  DELIVERY_FAILED: 'Failed to dispatch verification email. Please try again later.',
} as const;
