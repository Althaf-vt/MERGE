import { Inject, Injectable, Logger } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import {
  ISupportSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_MANUAL_ASSIGNMENT_SUMMARY } from '../../domain/constants/support.constants';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportActivityType, SupportSenderType } from '../../domain/enums/support.enums';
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
  ISupportAgentWorkloadSlotCommands,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
} from '../../domain/interfaces/support-workload-pool-repository.interface';
import { SupportCapacityOverrideReasonVO } from '../../domain/value-objects/support-capacity-override-reason.vo';
import {
  AssignSupportTicketManuallyCommand,
  IAssignSupportTicketManuallyUseCase,
  ManualSupportTicketAssignmentResult,
} from '../interfaces/assign-support-ticket-manually.use-case.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';
import { SupportTicketActivityEventMapper } from '../mappers/support-ticket-activity-event.mapper';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  IEnqueueSupportRoutingPoolDrainJob,
} from '../interfaces/support-job-queue.interface';

@Injectable()
export class AssignSupportTicketManuallyUseCase implements IAssignSupportTicketManuallyUseCase {
  private readonly _logger = new Logger(AssignSupportTicketManuallyUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY)
    private readonly _tickets: ISupportVersionedTicketRepository,
    @Inject(SUPPORT_AGENT_WORKLOAD_REPOSITORY)
    private readonly _workloads: ISupportAgentWorkloadSlotCommands,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY)
    private readonly _activities: ISupportTicketActivityWriter,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: ISupportSettingsFacade,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _events: IDomainEventPublisher,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drains: IEnqueueSupportRoutingPoolDrainJob,
  ) {}

  async execute(command: AssignSupportTicketManuallyCommand): Promise<ManualSupportTicketAssignmentResult> {
    const actorId = command.actorId.trim().toLowerCase();
    const assigneeId = command.assigneeId.trim().toLowerCase();
    const force = command.force === true;
    if (
      !(await this._admins.isAdminAuthorizedForSupport({
        adminId: actorId,
        requiredPermissions: [AdminPermission.SUPPORT_ASSIGN, ...(force ? [AdminPermission.SUPPORT_OVERRIDE] : [])],
      }))
    ) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.MANUAL_ASSIGNMENT_FORBIDDEN);
    }
    const reason = SupportCapacityOverrideReasonVO.forAssignment(command.reason, force)?.value ?? null;

    const ticket = await this._tickets.findById(command.ticketId);
    if (!ticket) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    const requiredPermissions = ticket.getManualAssignmentPermissions();
    if (!(await this._admins.isAdminAuthorizedForSupport({ adminId: assigneeId, requiredPermissions }))) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.ASSIGNEE_NOT_AUTHORIZED);
    }
    if (ticket.assignment.isAssignedTo(assigneeId)) return SupportTicketDtoMapper.toManualAssignmentResult(ticket);

    const capacity = ticket.requiresAgentCapacity()
      ? (await this._settings.getSupportPolicy()).supportMaxActiveTicketsPerAdmin
      : null;
    if (capacity !== null) await this._workloads.ensureWorkloadExists(assigneeId);
    const previousAssigneeId = ticket.assignment.isAssigned() ? ticket.assignment.assignedTo : null;
    const snapshot = ticket.toJSON();

    const saved = await this._transactions.runInTransaction(async (session) => {
      let capacityOverridden = false;
      if (capacity !== null) {
        const workload = await this._workloads.tryReserveSlot(assigneeId, capacity, force, session);
        if (!workload) throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.WORKLOAD_CAPACITY_EXCEEDED);
        capacityOverridden = workload.exceedsCapacity(capacity);
        if (previousAssigneeId && !(await this._workloads.releaseSlot(previousAssigneeId, session))) {
          throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.PREVIOUS_WORKLOAD_SLOT_MISSING);
        }
      }

      const assignedTicket = SupportTicket.restore(snapshot);
      assignedTicket.assignManual({ assigneeId, assignedBy: actorId, capacityOverridden, reason });
      const updated = await this._tickets.saveWithOptimisticLock(assignedTicket, snapshot.version, session);
      const activity = SupportTicketActivity.create({
        ticketId: updated.id ?? command.ticketId,
        activityType: previousAssigneeId ? SupportActivityType.TICKET_REASSIGNED : SupportActivityType.TICKET_ASSIGNED,
        actorType: SupportSenderType.ADMIN,
        actorId,
        summary: SUPPORT_MANUAL_ASSIGNMENT_SUMMARY,
        capacityOverridden,
        metadata: { assigneeId, previousAssigneeId, reason },
      });
      return { ticket: updated, activity: await this._activities.append(activity, session) };
    });

    try {
      await this._events.publish(SupportTicketActivityEventMapper.toAssignmentCommitted(saved.activity));
    } catch {
      this._logger.warn(SUPPORT_ERROR_MESSAGES.ASSIGNMENT_AUDIT_PUBLISH_FAILED(saved.activity.id ?? command.ticketId));
    }
    const drainPool = capacity !== null && previousAssigneeId ? saved.ticket.getAssignmentRoutingPool() : null;
    if (drainPool) {
      try {
        await this._drains.enqueuePoolDrain(drainPool);
      } catch {
        this._logger.warn(SUPPORT_ERROR_MESSAGES.POST_COMMIT_DRAIN_ENQUEUE_FAILED(drainPool));
      }
    }
    return SupportTicketDtoMapper.toManualAssignmentResult(saved.ticket);
  }
}
