export const SUPPORT_TICKET_EMAIL = {
  NO_REPLY_NOTICE: 'Do not reply to this email. Use the link below to view and reply in the portal.',
  OTP_SUBJECT: (appName: string) => `${appName} Support Verification Code`,
  OTP_DELIVERY_FAILED: 'Failed to dispatch support verification email. Please try again later.',
  TICKET_CREATED_SUBJECT: (ticketCode: string) => `Support Request Received (${ticketCode})`,
  TICKET_CREATED_DELIVERY_FAILED: 'Failed to dispatch support ticket confirmation email.',
  TICKET_REPLY_SUBJECT: (ticketCode: string) => `New Reply on Support Ticket (${ticketCode})`,
  TICKET_REPLY_DELIVERY_FAILED: 'Failed to dispatch support ticket reply notification email.',
  TICKET_RESOLVED_SUBJECT: (ticketCode: string) => `Support Ticket Resolved (${ticketCode})`,
  TICKET_RESOLVED_DELIVERY_FAILED: 'Failed to dispatch support ticket resolution email.',
  REOPEN_NOTICE: 'If your issue is not resolved, you can reopen this ticket within 7 days using the link below.',
  APPEAL_CTA_LABEL: 'Submit an appeal',
} as const;
