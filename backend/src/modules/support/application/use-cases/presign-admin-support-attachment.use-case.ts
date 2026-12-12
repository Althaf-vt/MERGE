import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IAdminSupportAuthorizationFacade,
  ADMIN_SUPPORT_FACADE,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../domain/constants/support.constants';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportAttachmentStorageService,
  SUPPORT_ATTACHMENT_STORAGE_SERVICE,
} from '../interfaces/support-attachment-storage.interface';
import {
  IPresignAdminSupportAttachmentUseCase,
  PresignAdminSupportAttachmentCommand,
} from '../interfaces/admin-support-attachment.use-cases.interface';
import { SupportAttachmentPresignedUrlResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportMessageDtoMapper } from '../mappers/support-message-dto.mapper';

@Injectable()
export class PresignAdminSupportAttachmentUseCase implements IPresignAdminSupportAttachmentUseCase {
  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
    @Inject(SUPPORT_ATTACHMENT_STORAGE_SERVICE) private readonly _attachmentStorage: ISupportAttachmentStorageService,
  ) {}

  public async execute(
    command: PresignAdminSupportAttachmentCommand,
  ): Promise<SupportAttachmentPresignedUrlResponseDto> {
    const ticket = await this._tickets.findById(command.ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }

    const requiresSafetyReview = ticket.requiresSafetyOversightForSupervisorAlerts();
    const requiredPermissions = [
      AdminPermission.SUPPORT_VIEW,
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

    const message = await this._messages.findByIdForTicket(command.messageId, command.ticketId);
    if (!message) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);
    }
    if (!Number.isSafeInteger(command.attachmentIndex) || command.attachmentIndex < 0) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);
    }

    const attachment = message.attachments[command.attachmentIndex];
    if (!attachment) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);
    }

    const url = await this._attachmentStorage.presign(attachment.s3Key, attachment.scanStatus);
    return SupportMessageDtoMapper.toAttachmentPresignedUrlResponseDto(
      url,
      SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
    );
  }
}
