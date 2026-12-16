import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { IEmailService } from '../../domain/interfaces/email-service.interface';
import { ErrorCode } from '../../domain/enums/error-code.enum';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { normalizeError } from '../../domain/utils/error.util';
import { EnvConfig } from '../config/env.config';
import { FRONTEND_ROUTES } from '../constants/frontend-routes.constant';
import { SUPPORT_SUPERVISOR_ALERT_EMAIL } from './constants/support-supervisor-alert-email.constant';
import { SUPPORT_TICKET_EMAIL } from './constants/support-ticket-email.constant';
import { EmailRenderOutput, EmailTemplates } from './templates/email.templates';

@Injectable()
export class NodeMailerEmailService implements IEmailService {
  private readonly _transporter: nodemailer.Transporter;
  private readonly _logger = new Logger(NodeMailerEmailService.name);

  constructor() {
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
    await this._sendEmail(
      to,
      EmailTemplates.userOtp(otp, expiresInSeconds),
      'Failed to dispatch verification email. Please try again later.',
    );
  }

  async sendAdminResetOtpEmail(to: string, otp: string): Promise<void> {
    await this._sendEmail(to, EmailTemplates.adminResetOtp(otp), 'Failed to dispatch administrative security email.');
  }

  async sendBanNotificationEmail(to: string, reason: string, appealUrl?: string): Promise<void> {
    await this._sendEmail(to, EmailTemplates.banNotification(reason, appealUrl));
  }

  async sendSuspensionNotificationEmail(to: string, reason: string, until: Date, appealUrl?: string): Promise<void> {
    await this._sendEmail(to, EmailTemplates.suspensionNotification(reason, until, appealUrl));
  }

  async sendAdminInviteEmail(to: string, token: string, inviterName: string): Promise<void> {
    await this._sendEmail(
      to,
      EmailTemplates.adminInvite(token, inviterName),
      'Failed to dispatch administrative invite email.',
    );
  }

  async sendSupportOtpEmail(to: string, otp: string, expiresInSeconds: number): Promise<void> {
    await this._sendEmail(
      to,
      EmailTemplates.supportOtp(otp, expiresInSeconds),
      SUPPORT_TICKET_EMAIL.OTP_DELIVERY_FAILED,
    );
  }

  async sendSupportTicketCreatedEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void> {
    await this._sendEmail(
      to,
      EmailTemplates.supportTicketCreated(ticketCode, trackingUrl),
      SUPPORT_TICKET_EMAIL.TICKET_CREATED_DELIVERY_FAILED,
    );
  }

  async sendSupportTicketReplyEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void> {
    await this._sendEmail(
      to,
      EmailTemplates.supportTicketReply(ticketCode, trackingUrl),
      SUPPORT_TICKET_EMAIL.TICKET_REPLY_DELIVERY_FAILED,
    );
  }

  async sendSupportTicketResolvedEmail(to: string, ticketCode: string, trackingUrl: string): Promise<void> {
    await this._sendEmail(
      to,
      EmailTemplates.supportTicketResolved(ticketCode, trackingUrl),
      SUPPORT_TICKET_EMAIL.TICKET_RESOLVED_DELIVERY_FAILED,
    );
  }

  async sendSupportSupervisorAlertEmail(to: string, ticketReference: string): Promise<void> {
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
    await this._sendEmail(
      to,
      EmailTemplates.supportSupervisorAlert(ticketReference, staffPortalUrl),
      SUPPORT_SUPERVISOR_ALERT_EMAIL.DELIVERY_FAILED,
    );
  }
}
