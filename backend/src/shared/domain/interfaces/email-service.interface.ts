export const EMAIL_SERVICE = Symbol('EMAIL_SERVICE');

export interface ISupportSupervisorAlertEmailSender {
  sendSupportSupervisorAlertEmail(to: string, ticketReference: string): Promise<void>;
}

export interface ISupportNotificationEmailSender {
  sendSupportOtpEmail(to: string, otp: string, expiresInSeconds: number): Promise<void>;
  sendSupportTicketCreatedEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void>;
  sendSupportTicketReplyEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void>;
  sendSupportTicketResolvedEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void>;
}

export interface IEmailService extends ISupportSupervisorAlertEmailSender, ISupportNotificationEmailSender {
  // For standard users (registration, etc.)
  sendOtpEmail(to: string, otp: string, expiresInSeconds?: number): Promise<void>;

  // For admins (password resets, high-security actions)
  sendAdminResetOtpEmail(to: string, otp: string): Promise<void>;
  sendAdminInviteEmail(to: string, token: string, inviterName: string): Promise<void>;
  // EDA notification contracts
  sendBanNotificationEmail(to: string, reason: string, appealUrl?: string): Promise<void>;
  sendSuspensionNotificationEmail(to: string, reason: string, until: Date, appealUrl?: string): Promise<void>;
}
