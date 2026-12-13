import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../domain/constants/support.constants';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportMessageVisibility } from '../../domain/enums/support.enums';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  ISupportAttachmentStorageService,
  SUPPORT_ATTACHMENT_STORAGE_SERVICE,
} from '../interfaces/support-attachment-storage.interface';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../interfaces/appeal-support-ticket-access.interface';
import { IPresignAppealSupportAttachmentUseCase } from '../interfaces/appeal-support-ticket.use-cases.interface';
import { SupportAttachmentPresignedUrlResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportMessageDtoMapper } from '../mappers/support-message-dto.mapper';

@Injectable()
export class PresignAppealSupportAttachmentUseCase implements IPresignAppealSupportAttachmentUseCase {
  constructor(
    @Inject(APPEAL_SUPPORT_TICKET_ACCESS_SERVICE) private readonly _appealAccess: IAppealSupportTicketAccessService,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
    @Inject(SUPPORT_ATTACHMENT_STORAGE_SERVICE) private readonly _attachmentStorage: ISupportAttachmentStorageService,
  ) {}

  public async execute(
    ticketCode: string,
    trackingToken: string,
    messageId: string,
    attachmentIndex: number,
  ): Promise<SupportAttachmentPresignedUrlResponseDto> {
    const ticket = await this._appealAccess.getAuthorizedTicket(ticketCode, trackingToken);
    const ticketId = ticket.id ?? '';
    const message = await this._messages.findByIdForTicket(messageId, ticketId);
    if (!message || message.visibility !== SupportMessageVisibility.PUBLIC) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);
    }
    if (!Number.isSafeInteger(attachmentIndex) || attachmentIndex < 0) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);
    }

    const attachment = message.attachments[attachmentIndex];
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
