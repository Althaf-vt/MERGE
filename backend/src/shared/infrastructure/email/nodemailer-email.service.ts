import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { IEmailService } from '../../domain/interfaces/email-service.interface';
import { ErrorCode } from '../../domain/enums/error-code.enum';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { normalizeError } from '../../domain/utils/error.util';
import { GENERAL_SETTINGS_FACADE } from '../../../modules/system-settings/application/interfaces/general-settings-facade.interface';
import type { IGeneralSettingsFacade } from '../../../modules/system-settings/application/interfaces/general-settings-facade.interface';
import { NOTIFICATION_SETTINGS_FACADE } from '../../../modules/system-settings/application/interfaces/notification-settings-facade.interface';
import type { INotificationSettingsFacade } from '../../../modules/system-settings/application/interfaces/notification-settings-facade.interface';
import { EnvConfig } from '../config/env.config';
import { FRONTEND_ROUTES } from '../constants/frontend-routes.constant';
import { ADMIN_AUTH_EMAIL } from './constants/admin-auth-email.constant';
import { SUPPORT_SUPERVISOR_ALERT_EMAIL } from './constants/support-supervisor-alert-email.constant';
import { SUPPORT_TICKET_EMAIL } from './constants/support-ticket-email.constant';
import { USER_OTP_EMAIL } from './constants/user-otp-email.constant';
import { EmailBrandingOptions, EmailRenderOutput, EmailTemplates } from './templates/email.templates';

@Injectable()
export class NodeMailerEmailService implements IEmailService {
  private readonly _transporter: nodemailer.Transporter;
  private readonly _logger = new Logger(NodeMailerEmailService.name);

  constructor(
    @Optional()
    @Inject(GENERAL_SETTINGS_FACADE)
    private readonly _generalSettingsFacade?: IGeneralSettingsFacade,
    @Optional()
    @Inject(NOTIFICATION_SETTINGS_FACADE)
    private readonly _notificationSettingsFacade?: INotificationSettingsFacade,
  ) {
    this._transporter = nodemailer.createTransport({
      host: EnvConfig.smtp.host,
      port: EnvConfig.smtp.port,
      secure: EnvConfig.smtp.secure,
      auth: {
        user: EnvConfig.smtp.user,
        pass: EnvConfig.smtp.pass,
      },
    });
  }

  private async _isOperationalEmailEnabled(): Promise<boolean> {
    if (!this._notificationSettingsFacade) {
      return true;
    }

    try {
      const notificationPolicy = await this._notificationSettingsFacade.getNotificationPolicy();
      return notificationPolicy.emailNotificationsEnabled;
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Falling back to enabled operational email delivery: ${message}`);
      return true;
    }
  }

  private async _resolveBranding(): Promise<EmailBrandingOptions> {
    if (!this._generalSettingsFacade) {
      return { platformName: EnvConfig.app.name };
    }

    try {
      const generalPolicy = await this._generalSettingsFacade.getGeneralPolicy();
      const platformName = generalPolicy.platformName?.trim() || EnvConfig.app.name;
      const supportEmail = generalPolicy.supportEmail?.trim() || undefined;
      return { platformName, supportEmail };
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Falling back to default email branding: ${message}`);
      return { platformName: EnvConfig.app.name };
    }
  }

  private async _sendEmail(to: string, output: EmailRenderOutput, errorMessageOnFailure?: string): Promise<void> {
    try {
      await this._transporter.sendMail({
        from: `"${output.fromName}" <${EnvConfig.smtp.from}>`,
        to,
        subject: output.subject,
        html: output.html,
        text: output.text,
      });
      this._logger.log(`Email dispatched successfully to ${to} [${output.subject}]`);
    } catch (error: unknown) {
      const { message, stack } = normalizeError(error);
      this._logger.error(`Failed to dispatch email to ${to} [${output.subject}]: ${message}`, stack);
      if (errorMessageOnFailure) {
        throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, errorMessageOnFailure);
      }
    }
  }

  async sendOtpEmail(to: string, otp: string, expiresInSeconds?: number): Promise<void> {
    const branding = await this._resolveBranding();
    await this._sendEmail(to, EmailTemplates.userOtp(otp, expiresInSeconds, branding), USER_OTP_EMAIL.DELIVERY_FAILED);
  }

  async sendAdminResetOtpEmail(to: string, otp: string): Promise<void> {
    const branding = await this._resolveBranding();
    await this._sendEmail(to, EmailTemplates.adminResetOtp(otp, branding), ADMIN_AUTH_EMAIL.RESET_OTP_DELIVERY_FAILED);
  }

  async sendBanNotificationEmail(to: string, reason: string, appealUrl?: string): Promise<void> {
    const branding = await this._resolveBranding();
    await this._sendEmail(to, EmailTemplates.banNotification(reason, appealUrl, branding));
  }

  async sendSuspensionNotificationEmail(to: string, reason: string, until: Date, appealUrl?: string): Promise<void> {
    const branding = await this._resolveBranding();
    await this._sendEmail(to, EmailTemplates.suspensionNotification(reason, until, appealUrl, branding));
  }

  async sendAdminInviteEmail(to: string, token: string, inviterName: string): Promise<void> {
    const branding = await this._resolveBranding();
    await this._sendEmail(
      to,
      EmailTemplates.adminInvite(token, inviterName, branding),
      ADMIN_AUTH_EMAIL.INVITE_DELIVERY_FAILED,
    );
  }

  async sendSupportOtpEmail(to: string, otp: string, expiresInSeconds: number): Promise<void> {
    const branding = await this._resolveBranding();
    await this._sendEmail(
      to,
      EmailTemplates.supportOtp(otp, expiresInSeconds, branding),
      SUPPORT_TICKET_EMAIL.OTP_DELIVERY_FAILED,
    );
  }

  async sendSupportTicketCreatedEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void> {
    if (!(await this._isOperationalEmailEnabled())) {
      this._logger.log(
        `Skipping support ticket created email to ${to} (${ticketCode}) because email notifications are disabled.`,
      );
      return;
    }

    const branding = await this._resolveBranding();
    await this._sendEmail(
      to,
      EmailTemplates.supportTicketCreated(ticketCode, trackingUrl, branding),
      SUPPORT_TICKET_EMAIL.TICKET_CREATED_DELIVERY_FAILED,
    );
  }

  async sendSupportTicketReplyEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void> {
    if (!(await this._isOperationalEmailEnabled())) {
      this._logger.log(
        `Skipping support ticket reply email to ${to} (${ticketCode}) because email notifications are disabled.`,
      );
      return;
    }

    const branding = await this._resolveBranding();
    await this._sendEmail(
      to,
      EmailTemplates.supportTicketReply(ticketCode, trackingUrl, branding),
      SUPPORT_TICKET_EMAIL.TICKET_REPLY_DELIVERY_FAILED,
    );
  }

  async sendSupportTicketResolvedEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void> {
    if (!(await this._isOperationalEmailEnabled())) {
      this._logger.log(
        `Skipping support ticket resolved email to ${to} (${ticketCode}) because email notifications are disabled.`,
      );
      return;
    }

    const branding = await this._resolveBranding();
    await this._sendEmail(
      to,
      EmailTemplates.supportTicketResolved(ticketCode, trackingUrl, branding),
      SUPPORT_TICKET_EMAIL.TICKET_RESOLVED_DELIVERY_FAILED,
    );
  }

  async sendSupportSupervisorAlertEmail(to: string, ticketReference: string): Promise<void> {
    if (!(await this._isOperationalEmailEnabled())) {
      this._logger.log(
        `Skipping support supervisor alert email to ${to} (${ticketReference}) because email notifications are disabled.`,
      );
      return;
    }

    const configuredUrl = EnvConfig.app.frontendUrl;
    const frontend = URL.canParse(configuredUrl) ? new URL(configuredUrl) : null;
    if (
      !frontend ||
      (frontend.protocol !== 'https:' && frontend.protocol !== 'http:') ||
      frontend.username ||
      frontend.password
    ) {
      throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, SUPPORT_SUPERVISOR_ALERT_EMAIL.INVALID_FRONTEND_URL);
    }

    const staffPortalUrl = new URL(FRONTEND_ROUTES.ADMIN_SUPPORT, frontend.origin).href;
    const branding = await this._resolveBranding();
    await this._sendEmail(
      to,
      EmailTemplates.supportSupervisorAlert(ticketReference, staffPortalUrl, branding),
      SUPPORT_SUPERVISOR_ALERT_EMAIL.DELIVERY_FAILED,
    );
  }
}
