import { Inject, Injectable, Logger } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import {
  ISupportSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_TICKET_ACTIVITY_SUMMARIES } from '../../domain/constants/support.constants';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import {
  SupportActivityType,
  SupportSenderType,
  TicketCategory,
  TicketPriority,
} from '../../domain/enums/support.enums';
import {
  ISupportTicketActivityRepository,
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
import { SupportClassificationRoutingPolicy } from '../../domain/policies/support-classification-routing.policy';
import { SupportPrioritySlaPolicy } from '../../domain/policies/support-priority-sla.policy';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
} from '../interfaces/support-job-queue.interface';
import {
  ITriageSupportTicketUseCase,
  TriageSupportTicketCommand,
} from '../interfaces/admin-support-mutation.use-cases.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';

@Injectable()
export class TriageSupportTicketUseCase implements ITriageSupportTicketUseCase {
  private readonly _logger = new Logger(TriageSupportTicketUseCase.name);

  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activities: ISupportTicketActivityRepository,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: ISupportSettingsFacade,
    @Inject(ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB) private readonly _alerts: IEnqueueSupportSupervisorAlertJob,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drains: IEnqueueSupportRoutingPoolDrainJob,
  ) {}

  public async execute(command: TriageSupportTicketCommand): Promise<ClassifyTicketResult> {
    const ticket = await this._tickets.findById(command.ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }

    const targetCategory = SupportClassificationRoutingPolicy.categoryForTopic(command.topic);
    const requiresSafetyReview =
      ticket.requiresSafetyOversightForSupervisorAlerts() ||
      command.priority === TicketPriority.P0 ||
      targetCategory === TicketCategory.SAFETY_AND_APPEALS;
    const requiredPermissions = [
      AdminPermission.SUPPORT_TRIAGE,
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
          : SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN,
      );
    }

    const { supportSlaDefaults } = await this._settings.getSupportPolicy();
    const now = new Date();
    const expectedVersion = ticket.version;
    ticket.confirmManualTriage({
      topic: command.topic,
      priority: command.priority,
      slaWindow: SupportPrioritySlaPolicy.slaWindowForPriority(command.priority, supportSlaDefaults),
      triagedByAdminId: command.adminId,
      now,
    });

    const changedTicket = SupportTicket.restore(ticket.toJSON());
    const saved = await this._transactions.runInTransaction(async (session) => {
      const persistedTicket = await this._tickets.saveWithOptimisticLock(changedTicket, expectedVersion, session);
      await this._activities.append(
        SupportTicketActivity.create({
          ticketId: persistedTicket.id ?? command.ticketId,
          activityType: SupportActivityType.MANUAL_TRIAGE_CONFIRMED,
          actorType: SupportSenderType.ADMIN,
          actorId: command.adminId,
          summary: SUPPORT_TICKET_ACTIVITY_SUMMARIES.MANUAL_TRIAGE_CONFIRMED,
          metadata: {
            topic: command.topic,
            priority: command.priority,
            category: targetCategory,
          },
          now: persistedTicket.updatedAt,
        }),
        session,
      );
      return persistedTicket;
    });

    if (saved.isEscalated) {
      await this._enqueuePostCommit('supervisor alert handoff', saved, () =>
        this._alerts.enqueueSupervisorAlert(saved.id ?? command.ticketId),
      );
    }
    const roundRobinPool = saved.getRoundRobinRoutingPool();
    if (roundRobinPool) {
      await this._enqueuePostCommit('routing pool drain handoff', saved, () =>
        this._drains.enqueuePoolDrain(roundRobinPool),
      );
    }
    return SupportTicketDtoMapper.toClassificationResult(saved, saved.isEscalated, null);
  }

  private async _enqueuePostCommit(
    operation: string,
    ticket: SupportTicket,
    enqueue: () => Promise<void>,
  ): Promise<void> {
    try {
      await enqueue();
    } catch (error: unknown) {
      this._logger.error(
        `${SUPPORT_ERROR_MESSAGES.POST_COMMIT_SUPPORT_OPERATION_FAILED(operation, ticket.ticketCode)} ${getErrorMessage(error)}`,
      );
    }
  }
}
