export const ADMIN_AUTH_EMAIL = {
  RESET_OTP_EXPIRY_MINUTES: 10,
  INVITE_EXPIRY_HOURS: 24,
  RESET_OTP_SUBJECT: (appName: string) => `${appName} Admin Portal - Password Reset Code`,
  INVITE_SUBJECT: (appName: string) => `${appName} Admin Portal - Secure Invitation`,
  RESET_OTP_DELIVERY_FAILED: 'Failed to dispatch administrative security email.',
  INVITE_DELIVERY_FAILED: 'Failed to dispatch administrative invite email.',
} as const;
