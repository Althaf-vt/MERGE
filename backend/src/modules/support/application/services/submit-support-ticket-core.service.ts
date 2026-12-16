import { randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  ISupportAppealTokenService,
  SUPPORT_APPEAL_TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/support-appeal-token.interface';
import {
  EMAIL_SERVICE,
  ISupportNotificationEmailSender,
} from '../../../../shared/domain/interfaces/email-service.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  SUPPORT_POLICY,
  SUPPORT_POST_COMMIT_OPERATIONS,
  SUPPORT_TICKET_ACTIVITY_SUMMARIES,
} from '../../domain/constants/support.constants';
import { SupportMessage } from '../../domain/entities/support-message.entity';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SupportActivityType,
  SupportMessageVisibility,
  SupportRoutingPoolKey,
  SupportSenderType,
  TicketPriority,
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
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
} from '../../domain/interfaces/support-transaction.interface';
import { SupportPrioritySlaPolicy } from '../../domain/policies/support-priority-sla.policy';
import { SupportDeterministicSafetyPolicy } from '../../domain/policies/support-deterministic-safety.policy';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import {
  ISupportAttachmentStorageService,
  SUPPORT_ATTACHMENT_STORAGE_SERVICE,
} from '../interfaces/support-attachment-storage.interface';
import {
  ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB,
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
  IEnqueueSupportAttachmentScanJob,
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
  IEnqueueSupportTicketClassificationJob,
} from '../interfaces/support-job-queue.interface';
import {
  ISupportTicketIntakeConfig,
  ISubmitSupportTicketCoreService,
  SUPPORT_TICKET_INTAKE_CONFIG,
  AuthenticatedSupportTicketIntakeResult,
  PublicSupportTicketIntakeResult,
  SubmitAuthenticatedSupportTicketRequest,
  SubmitPublicSupportTicketRequest,
  SubmitSupportTicketRequest,
  SupportTicketIntakeResult,
  SupportTicketAttachmentInput,
} from '../interfaces/support-ticket-intake.interface';
import { SupportTicketActivityEventMapper } from '../mappers/support-ticket-activity-event.mapper';
import { createSupportAppealTicketLink } from '../utils/support-appeal-ticket-link.util';

@Injectable()
export class SubmitSupportTicketCoreService implements ISubmitSupportTicketCoreService {
  private readonly _logger = new Logger(SubmitSupportTicketCoreService.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activities: ISupportTicketActivityWriter,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(SUPPORT_ATTACHMENT_STORAGE_SERVICE) private readonly _attachmentStorage: ISupportAttachmentStorageService,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: ISystemSettingsFacade,
    @Inject(ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB)
    private readonly _classification: IEnqueueSupportTicketClassificationJob,
    @Inject(ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB)
    private readonly _supervisorAlerts: IEnqueueSupportSupervisorAlertJob,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB)
    private readonly _routingDrains: IEnqueueSupportRoutingPoolDrainJob,
    @Inject(EMAIL_SERVICE) private readonly _email: ISupportNotificationEmailSender,
    @Inject(SUPPORT_TICKET_INTAKE_CONFIG) private readonly _intakeConfig: ISupportTicketIntakeConfig,
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokens: ISupportAppealTokenService,
    @Inject(ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB)
    private readonly _attachmentScans: IEnqueueSupportAttachmentScanJob,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _domainEvents: IDomainEventPublisher,
  ) {}

  public async submit(request: SubmitPublicSupportTicketRequest): Promise<PublicSupportTicketIntakeResult>;
  public async submit(
    request: SubmitAuthenticatedSupportTicketRequest,
  ): Promise<AuthenticatedSupportTicketIntakeResult>;
  public async submit(request: SubmitSupportTicketRequest): Promise<SupportTicketIntakeResult> {
    const idempotencyKey = request.idempotencyKey.trim();
    if (!idempotencyKey) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.IDEMPOTENCY_KEY_REQUIRED);
    }

    const existing = await this._tickets.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      if (!this._isSameIdempotentRequest(existing, request)) {
        throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.IDEMPOTENCY_KEY_CONFLICT);
      }
      return this._createIntakeResult(existing);
    }

    const attachments = request.attachments ?? [];
    if (attachments.length > SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TOO_MANY_ATTACHMENTS);
    }

    const activeCount = request.userId
      ? await this._tickets.countActiveByUserId(request.userId)
      : await this._tickets.countActiveByRequesterEmail(request.requesterEmail);
    if (activeCount >= SUPPORT_POLICY.MAX_ACTIVE_TICKETS_PER_USER) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.MAX_ACTIVE_TICKETS_REACHED);
    }

    if (request.content.parentTicketId) {
      const parent = await this._tickets.findById(request.content.parentTicketId);
      if (!parent) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.PARENT_TICKET_INVALID);
      }
      parent.assertValidFollowUpParent(request.userId, request.requesterEmail);
    }

    const now = new Date();
    const settings = await this._settings.getSupportPolicy();
    const ticketId = randomBytes(12).toString('hex');
    const ticketCode = SubmitSupportTicketCoreService._createTicketCode(ticketId, now);
    const safetyAssessment = SupportDeterministicSafetyPolicy.assess(
      request.content.subject,
      request.content.description,
    );
    const initialPriority = safetyAssessment.priority ?? TicketPriority.P3;
    const ticket = SupportTicket.create({
      id: ticketId,
      ticketCode,
      userId: request.userId,
      requesterEmail: request.requesterEmail,
      submissionChannel: request.submissionChannel,
      idempotencyKey,
      subject: request.content.subject,
      description: request.content.description,
      hintCategory: request.content.hintCategory,
      parentTicketId: request.content.parentTicketId,
      relatedEntityRef: request.content.relatedEntityRef,
      initialPriority,
      slaWindow: SupportPrioritySlaPolicy.slaWindowForPriority(initialPriority, settings.supportSlaDefaults),
      now,
    });
    if (safetyAssessment.requiresImmediateSupervisorAlert) {
      ticket.escalateDeterministicSafetyRisk(
        safetyAssessment.suggestedTopic,
        safetyAssessment.safetyScore,
        SupportPrioritySlaPolicy.slaWindowForPriority(TicketPriority.P0, settings.supportSlaDefaults),
        now,
      );
    }

    const uploadedAttachments = await this._uploadAttachments(ticketId, attachments);
    let savedTicket: SupportTicket;
    let savedMessageId: string | undefined;
    let savedActivity: SupportTicketActivity;
    try {
      const persisted = await this._transactions.runInTransaction(async (session) => {
        const createdTicket = await this._tickets.create(ticket, session);
        const savedTicketId = createdTicket.id ?? ticketId;
        const createdMessage = await this._messages.create(
          SupportMessage.create({
            ticketId: savedTicketId,
            visibility: SupportMessageVisibility.PUBLIC,
            senderType: SupportSenderType.USER,
            senderId: request.userId,
            body: request.content.description,
            attachments: uploadedAttachments,
            now,
          }),
          session,
        );
        const createdActivity = await this._activities.append(
          SupportTicketActivity.create({
            ticketId: savedTicketId,
            activityType: SupportActivityType.TICKET_CREATED,
            actorType: SupportSenderType.USER,
            actorId: request.userId,
            summary: SUPPORT_TICKET_ACTIVITY_SUMMARIES.TICKET_CREATED,
            metadata: safetyAssessment.requiresImmediateSupervisorAlert
              ? {
                  deterministicSafetyEscalation: true,
                  matchedRuleKey: safetyAssessment.matchedRuleKey,
                  safetyScore: safetyAssessment.safetyScore,
                }
              : undefined,
            now,
          }),
          session,
        );
        return { ticket: createdTicket, messageId: createdMessage.id, activity: createdActivity };
      });
      savedTicket = persisted.ticket;
      savedMessageId = persisted.messageId;
      savedActivity = persisted.activity;
    } catch (error: unknown) {
      await this._deleteUploadedAttachments(uploadedAttachments, ticketId);
      throw error;
    }

    await this._enqueuePostCommit(SUPPORT_POST_COMMIT_OPERATIONS.TICKET_INTAKE_AUDIT_EVENT, savedTicket, () =>
      this._domainEvents.publish(
        SupportTicketActivityEventMapper.toTicketIntakeCommitted(savedActivity, savedTicket.submissionChannel),
      ),
    );

    if (uploadedAttachments.length > 0 && savedMessageId) {
      const scanMessageId = savedMessageId;
      await this._enqueuePostCommit('attachment scan handoff', savedTicket, () =>
        this._attachmentScans.enqueueAttachmentScan(savedTicket.id ?? ticketId, scanMessageId),
      );
    }

    if (safetyAssessment.requiresImmediateSupervisorAlert) {
      await this._enqueuePostCommit('immediate supervisor alert handoff', savedTicket, () =>
        this._supervisorAlerts.enqueueSupervisorAlert(ticketId),
      );
      await this._enqueuePostCommit('immediate safety pool drain handoff', savedTicket, () =>
        this._routingDrains.enqueuePoolDrain(SupportRoutingPoolKey.SAFETY),
      );
    }
    await this._enqueuePostCommit('classification handoff', savedTicket, () =>
      this._classification.enqueueClassification(ticketId),
    );
    const intakeResult = this._createIntakeResult(savedTicket);
    await this._enqueuePostCommit('confirmation email delivery', savedTicket, () =>
      this._email.sendSupportTicketCreatedEmail(
        request.requesterEmail,
        savedTicket.ticketCode,
        intakeResult.trackingToken
          ? createSupportAppealTicketLink(
              this._intakeConfig.supportAppealUrl,
              savedTicket.ticketCode,
              intakeResult.trackingToken,
            )
          : this._intakeConfig.supportPortalUrl,
      ),
    );
    return intakeResult;
  }

  private _createIntakeResult(ticket: SupportTicket): SupportTicketIntakeResult {
    const trackingToken =
      ticket.userId === null
        ? this._appealTokens.signToken({
            email: ticket.requesterEmail,
            scope: 'TICKET_ACCESS',
            ticketCode: ticket.ticketCode,
          })
        : null;
    return { ticket, trackingToken };
  }

  private static _createTicketCode(ticketId: string, now: Date): string {
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    return `${SUPPORT_POLICY.TICKET_CODE_PREFIX}-${datePart}-${ticketId.toUpperCase()}`;
  }

  private _isSameIdempotentRequest(ticket: SupportTicket, request: SubmitSupportTicketRequest): boolean {
    const sameRequester = request.userId
      ? ticket.isOwnedByUser(request.userId)
      : ticket.userId === null && ticket.isRequestedByEmail(request.requesterEmail);
    const relatedEntityRef = ticket.relatedEntityRef;
    const requestedRelatedEntityRef = request.content.relatedEntityRef;

    return (
      sameRequester &&
      ticket.requesterEmail === request.requesterEmail.trim().toLowerCase() &&
      ticket.submissionChannel === request.submissionChannel &&
      ticket.subject === request.content.subject.trim() &&
      ticket.description === request.content.description.trim() &&
      ticket.classification.hintCategory === (request.content.hintCategory ?? null) &&
      ticket.parentTicketId === (request.content.parentTicketId ?? null) &&
      relatedEntityRef?.entityType === requestedRelatedEntityRef?.entityType &&
      relatedEntityRef?.entityId === requestedRelatedEntityRef?.entityId
    );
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

  private async _enqueuePostCommit(operation: string, ticket: SupportTicket, work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error: unknown) {
      this._logger.error(
        `${SUPPORT_ERROR_MESSAGES.POST_COMMIT_INTAKE_OPERATION_FAILED(operation, ticket.ticketCode)} ${getErrorMessage(error)}`,
      );
    }
  }
}
