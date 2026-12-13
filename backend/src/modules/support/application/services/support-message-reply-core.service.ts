import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_POLICY, SUPPORT_TICKET_ACTIVITY_SUMMARIES } from '../../domain/constants/support.constants';
import { SupportMessage } from '../../domain/entities/support-message.entity';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SupportActivityType,
  SupportMessageVisibility,
  SupportSenderType,
  TicketStatus,
} from '../../domain/enums/support.enums';
import { SupportAttachmentMeta } from '../../domain/interfaces/support-message.types';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  ISupportTicketActivityWriter,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportVersionedTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
} from '../../domain/interfaces/support-transaction.interface';
import {
  ISupportAttachmentStorageService,
  SUPPORT_ATTACHMENT_STORAGE_SERVICE,
} from '../interfaces/support-attachment-storage.interface';
import {
  IResumeSupportTicketFromUserReplyUseCase,
  RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE,
} from '../interfaces/resume-support-ticket-from-user-reply.use-case.interface';
import {
  ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB,
  IEnqueueSupportAttachmentScanJob,
} from '../interfaces/support-job-queue.interface';
import {
  ISupportMessageReplyCoreService,
  SupportMessageReplyRequest,
} from '../interfaces/support-message-reply-core.interface';
import { SupportTicketAttachmentInput } from '../interfaces/support-ticket-intake.interface';
import { SupportMessageResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportMessageDtoMapper } from '../mappers/support-message-dto.mapper';

@Injectable()
export class SupportMessageReplyCoreService implements ISupportMessageReplyCoreService {
  private readonly _logger = new Logger(SupportMessageReplyCoreService.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportVersionedTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activities: ISupportTicketActivityWriter,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(SUPPORT_ATTACHMENT_STORAGE_SERVICE) private readonly _attachmentStorage: ISupportAttachmentStorageService,
    @Inject(RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE)
    private readonly _resumeTicket: IResumeSupportTicketFromUserReplyUseCase,
    @Inject(ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB)
    private readonly _attachmentScans: IEnqueueSupportAttachmentScanJob,
  ) {}

  public async reply(request: SupportMessageReplyRequest): Promise<SupportMessageResponseDto> {
    const ticket = await this._tickets.findById(request.ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    if (request.senderType === SupportSenderType.USER) {
      ticket.assertAcceptsUserReply();
    }

    const attachments = request.attachments ?? [];
    if (attachments.length > SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TOO_MANY_ATTACHMENTS);
    }

    const ticketId = ticket.id ?? request.ticketId;
    const now = new Date();
    const uploadedAttachments = await this._uploadAttachments(ticketId, attachments);
    const expectedVersion = ticket.version;
    const changedTicket = SupportTicket.restore(ticket.toJSON());
    if (request.senderType === SupportSenderType.ADMIN && request.visibility === SupportMessageVisibility.PUBLIC) {
      changedTicket.recordFirstPublicAdminReply(now);
      if (ticket.status === TicketStatus.OPEN) changedTicket.startInvestigation(now);
    }
    changedTicket.recordMessageActivity(now);

    let savedReply: SupportMessage;
    try {
      const reply = SupportMessage.create({
        ticketId,
        visibility: request.visibility,
        senderType: request.senderType,
        senderId: request.senderId,
        senderDisplayAlias: request.senderDisplayAlias,
        body: request.body,
        attachments: uploadedAttachments,
        now,
      });
      savedReply = await this._transactions.runInTransaction(async (session) => {
        await this._tickets.saveWithOptimisticLock(changedTicket, expectedVersion, session);
        const createdReply = await this._messages.create(reply, session);
        await this._activities.append(
          SupportTicketActivity.create({
            ticketId,
            activityType: SupportMessageReplyCoreService._activityTypeFor(request),
            actorType: request.senderType,
            actorId: request.senderId,
            summary: SupportMessageReplyCoreService._activitySummaryFor(request),
            now,
          }),
          session,
        );
        return createdReply;
      });
    } catch (error: unknown) {
      await this._deleteUploadedAttachments(uploadedAttachments, ticketId);
      throw error;
    }

    if (uploadedAttachments.length > 0 && savedReply.id) {
      try {
        await this._attachmentScans.enqueueAttachmentScan(ticketId, savedReply.id);
      } catch (error: unknown) {
        this._logger.warn(
          `${SUPPORT_ERROR_MESSAGES.POST_COMMIT_ATTACHMENT_SCAN_ENQUEUE_FAILED(ticketId)} ${getErrorMessage(error)}`,
        );
      }
    }

    if (request.senderType === SupportSenderType.USER && ticket.status === TicketStatus.WAITING_FOR_USER) {
      try {
        await this._resumeTicket.execute(ticketId);
      } catch (error: unknown) {
        this._logger.error(
          `${SUPPORT_ERROR_MESSAGES.POST_COMMIT_REPLY_RESUME_FAILED(ticketId)} ${getErrorMessage(error)}`,
        );
      }
    }

    return SupportMessageDtoMapper.toResponseDto(savedReply);
  }

  private static _activityTypeFor(request: SupportMessageReplyRequest): SupportActivityType {
    if (request.senderType === SupportSenderType.USER || request.visibility === SupportMessageVisibility.PUBLIC) {
      return SupportActivityType.PUBLIC_REPLY_POSTED;
    }
    return SupportActivityType.INTERNAL_NOTE_ADDED;
  }

  private static _activitySummaryFor(request: SupportMessageReplyRequest): string {
    if (request.senderType === SupportSenderType.USER) return SUPPORT_TICKET_ACTIVITY_SUMMARIES.USER_REPLIED;
    return request.visibility === SupportMessageVisibility.PUBLIC
      ? SUPPORT_TICKET_ACTIVITY_SUMMARIES.ADMIN_PUBLIC_REPLY
      : SUPPORT_TICKET_ACTIVITY_SUMMARIES.ADMIN_INTERNAL_NOTE;
  }

  private async _uploadAttachments(
    ticketId: string,
    attachments: readonly SupportTicketAttachmentInput[],
  ): Promise<SupportAttachmentMeta[]> {
    const uploaded: SupportAttachmentMeta[] = [];
    try {
      for (const attachment of attachments) {
        const result = await this._attachmentStorage.upload(ticketId, attachment.buffer);
        uploaded.push({
          s3Key: result.key,
          fileName: attachment.originalName,
          mimeType: result.mimeType,
          sizeBytes: result.sizeBytes,
          scanStatus: AttachmentScanStatus.PENDING,
        });
      }
      return uploaded;
    } catch (error: unknown) {
      await this._deleteUploadedAttachments(uploaded, ticketId);
      throw error;
    }
  }

  private async _deleteUploadedAttachments(
    attachments: readonly Pick<SupportAttachmentMeta, 's3Key'>[],
    ticketId: string,
  ): Promise<void> {
    for (const attachment of attachments) {
      try {
        await this._attachmentStorage.delete(attachment.s3Key);
      } catch (error: unknown) {
        this._logger.warn(
          `${SUPPORT_ERROR_MESSAGES.INTAKE_ATTACHMENT_CLEANUP_FAILED(ticketId)} ${getErrorMessage(error)}`,
        );
      }
    }
  }
}
