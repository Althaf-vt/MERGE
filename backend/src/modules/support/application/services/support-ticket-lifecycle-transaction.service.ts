import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
} from '../../domain/interfaces/support-transaction.interface';
import {
  ISupportAgentWorkloadRepository,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
} from '../../domain/interfaces/support-workload-pool-repository.interface';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import {
  ISupportTicketLifecycleTransaction,
  SupportTicketLifecycleTransition,
} from '../interfaces/support-ticket-lifecycle-transaction.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';

@Injectable()
export class SupportTicketLifecycleTransactionService implements ISupportTicketLifecycleTransaction {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY)
    private readonly _tickets: Pick<ISupportTicketRepository, 'findById' | 'saveWithOptimisticLock'>,
    @Inject(SUPPORT_AGENT_WORKLOAD_REPOSITORY)
    private readonly _workloads: Pick<
      ISupportAgentWorkloadRepository,
      'ensureWorkloadExists' | 'releaseSlot' | 'tryReserveSlot'
    >,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: Pick<ISystemSettingsFacade, 'getSupportPolicy'>,
  ) {}

  public async applyTransition(
    ticketId: string,
    transition: SupportTicketLifecycleTransition,
  ): Promise<SupportTicketLifecycleResult> {
    const ticket = await this._tickets.findById(ticketId);
    if (!ticket) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);

    const priorSlotOwner = ticket.consumesAgentCapacity() ? ticket.assignment.assignedTo : null;
    await transition(ticket);
    const nextSlotOwner = ticket.consumesAgentCapacity() ? ticket.assignment.assignedTo : null;
    const releasingOwner = priorSlotOwner !== nextSlotOwner ? priorSlotOwner : null;
    const reattachingOwner = priorSlotOwner !== nextSlotOwner ? nextSlotOwner : null;
    const capacity = reattachingOwner ? await this._prepareReattachment(ticket, reattachingOwner) : null;
    const snapshot = ticket.toJSON();

    const saved = await this._transactions.runInTransaction(async (session) => {
      const changed = SupportTicket.restore(snapshot);
      if (releasingOwner && !(await this._workloads.releaseSlot(releasingOwner, session))) {
        throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.PREVIOUS_WORKLOAD_SLOT_MISSING);
      }
      if (
        reattachingOwner &&
        (capacity === null || !(await this._workloads.tryReserveSlot(reattachingOwner, capacity, false, session)))
      ) {
        changed.releaseAssignment();
      }
      return this._tickets.saveWithOptimisticLock(changed, snapshot.version, session);
    });
    const drainPool = releasingOwner ? saved.classification.routingPool : saved.getRoundRobinRoutingPool();
    return SupportTicketDtoMapper.toLifecycleResult(saved, drainPool);
  }

  private async _prepareReattachment(ticket: SupportTicket, adminId: string): Promise<number | null> {
    const requiredPermissions = ticket.getAssignmentPermissions();
    if (
      !requiredPermissions ||
      !(await this._admins.isAdminAuthorizedForSupport({ adminId, requiredPermissions, requireAvailability: true }))
    ) {
      return null;
    }
    const { supportMaxActiveTicketsPerAdmin } = await this._settings.getSupportPolicy();
    await this._workloads.ensureWorkloadExists(adminId);
    return supportMaxActiveTicketsPerAdmin;
  }
}
