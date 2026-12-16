export const MODERATION_SANCTION_EMAIL = {
  BAN_SUBJECT: (appName: string) => `Important Notice Regarding Your ${appName} Account`,
  SUSPENSION_SUBJECT: 'Notice of Temporary Account Suspension',
} as const;
