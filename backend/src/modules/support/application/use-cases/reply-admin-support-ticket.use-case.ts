import { Inject, Injectable, Logger } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  EMAIL_SERVICE,
  ISupportNotificationEmailSender,
} from '../../../../shared/domain/interfaces/email-service.interface';
import {
  ISupportAppealTokenService,
  SUPPORT_APPEAL_TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/support-appeal-token.interface';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { SupportMessageVisibility, SupportSenderType } from '../../domain/enums/support.enums';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportMessageReplyCoreService,
  SUPPORT_MESSAGE_REPLY_CORE_SERVICE,
} from '../interfaces/support-message-reply-core.interface';
import {
  IReplyAdminSupportTicketUseCase,
  ReplyAdminSupportTicketCommand,
  SupportAdminReplyConfig,
  SUPPORT_ADMIN_REPLY_CONFIG,
} from '../interfaces/admin-support-mutation.use-cases.interface';
import { SupportMessageResponseDto } from '../dtos/support-ticket-response.dto';
import { createSupportAppealTicketLink } from '../utils/support-appeal-ticket-link.util';

@Injectable()
export class ReplyAdminSupportTicketUseCase implements IReplyAdminSupportTicketUseCase {
  private readonly _logger = new Logger(ReplyAdminSupportTicketUseCase.name);

  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPLY_CORE_SERVICE) private readonly _replyCore: ISupportMessageReplyCoreService,
    @Inject(EMAIL_SERVICE) private readonly _email: ISupportNotificationEmailSender,
    @Inject(SUPPORT_ADMIN_REPLY_CONFIG) private readonly _config: SupportAdminReplyConfig,
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokens: ISupportAppealTokenService,
  ) {}

  public async execute(command: ReplyAdminSupportTicketCommand): Promise<SupportMessageResponseDto> {
    const ticket = await this._tickets.findById(command.ticketId);
    if (!ticket?.id) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }

    const requiresSafetyReview = ticket.requiresSafetyOversightForSupervisorAlerts();
    const requiredPermissions = [
      AdminPermission.SUPPORT_MANAGE,
      ...(requiresSafetyReview ? [AdminPermission.SUPPORT_SAFETY_REVIEW] : []),
    ];
    if (
      !(await this._admins.isAdminAuthorizedForSupport({
        adminId: command.adminId,
        requiredPermissions,
      }))
    ) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        requiresSafetyReview
          ? SUPPORT_ERROR_MESSAGES.SAFETY_REVIEW_PERMISSION_REQUIRED
          : SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN,
      );
    }

    const message = await this._replyCore.reply({
      ticketId: ticket.id,
      senderType: SupportSenderType.ADMIN,
      senderId: command.adminId,
      senderDisplayAlias:
        command.visibility === SupportMessageVisibility.PUBLIC ? SUPPORT_POLICY.STAFF_PUBLIC_DISPLAY_ALIAS : undefined,
      visibility: command.visibility,
      body: command.body,
      attachments: command.attachments,
    });

    if (command.visibility === SupportMessageVisibility.PUBLIC) {
      try {
        const trackingUrl =
          ticket.userId === null
            ? createSupportAppealTicketLink(
                this._config.supportAppealUrl,
                ticket.ticketCode,
                this._appealTokens.signToken({
                  email: ticket.requesterEmail,
                  scope: 'TICKET_ACCESS',
                  ticketCode: ticket.ticketCode,
                }),
              )
            : this._config.supportPortalUrl;
        await this._email.sendSupportTicketReplyEmail(ticket.requesterEmail, ticket.ticketCode, trackingUrl);
      } catch (error: unknown) {
        this._logger.error(
          `${SUPPORT_ERROR_MESSAGES.POST_COMMIT_SUPPORT_OPERATION_FAILED('reply email delivery', ticket.ticketCode)} ${getErrorMessage(error)}`,
        );
      }
    }

    return message;
  }
}
