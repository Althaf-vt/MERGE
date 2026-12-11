import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_POLICY, SUPPORT_ROUND_ROBIN_MESSAGES } from '../../domain/constants/support.constants';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportActivityType, SupportRoutingPoolKey, SupportSenderType } from '../../domain/enums/support.enums';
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
import {
  ISupportAgentWorkloadRepository,
  ISupportRotationPoolRepository,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
  SUPPORT_ROTATION_POOL_REPOSITORY,
} from '../../domain/interfaces/support-workload-pool-repository.interface';
import {
  IAssignSupportTicketRoundRobinUseCase,
  RoundRobinAssignmentOutcome,
} from '../interfaces/assign-support-ticket-round-robin.use-case.interface';

@Injectable()
export class AssignSupportTicketRoundRobinUseCase implements IAssignSupportTicketRoundRobinUseCase {
  private readonly _logger = new Logger(AssignSupportTicketRoundRobinUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY)
    private readonly _tickets: Pick<ISupportTicketRepository, 'findById' | 'assignUnassignedAtomically'>,
    @Inject(SUPPORT_AGENT_WORKLOAD_REPOSITORY)
    private readonly _workloads: Pick<ISupportAgentWorkloadRepository, 'ensureWorkloadExists' | 'tryReserveSlot'>,
    @Inject(SUPPORT_ROTATION_POOL_REPOSITORY) private readonly _pools: ISupportRotationPoolRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY)
    private readonly _activities: Pick<ISupportTicketActivityRepository, 'append'>,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: Pick<ISystemSettingsFacade, 'getSupportPolicy'>,
  ) {}

  async execute(ticketId: string, poolKey: SupportRoutingPoolKey): Promise<RoundRobinAssignmentOutcome> {
    for (let attempt = 0; attempt < SUPPORT_POLICY.ROUND_ROBIN_ASSIGNMENT_ATTEMPTS; attempt += 1) {
      const ticket = await this._tickets.findById(ticketId);
      if (!ticket || ticket.getRoundRobinRoutingPool() !== poolKey) return RoundRobinAssignmentOutcome.NOT_ROUTABLE;

      try {
        return await this._assignToEligibleAdmin(ticketId, ticket, poolKey);
      } catch (error: unknown) {
        if (
          !(error instanceof DomainException) ||
          error.code !== ErrorCode.CONFLICT ||
          error.message !== SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT
        ) {
          throw error;
        }
      }
    }

    return RoundRobinAssignmentOutcome.CONTENDED;
  }

  private async _assignToEligibleAdmin(
    ticketId: string,
    ticket: SupportTicket,
    poolKey: SupportRoutingPoolKey,
  ): Promise<RoundRobinAssignmentOutcome> {
    const [pool, settings] = await Promise.all([
      this._pools.findOrCreateByPoolKey(poolKey),
      this._settings.getSupportPolicy(),
    ]);
    const candidates = await this._admins.getEligibleSupportAdmins([...pool.requiredPermissions]);
    const candidateIds = candidates.map((admin) => admin.id);
    const orderedCandidateIds = pool.orderCandidatesAfterCursor(candidateIds);
    const snapshot = ticket.toJSON();

    for (const adminId of orderedCandidateIds) {
      const isEligible = await this._admins.isAdminAuthorizedForSupport({
        adminId,
        requiredPermissions: pool.requiredPermissions,
        requireAvailability: true,
      });
      if (!isEligible) continue;
      await this._workloads.ensureWorkloadExists(adminId);
      const ticketToAssign = SupportTicket.restore(snapshot);
      ticketToAssign.assignRoundRobin(adminId);

      const assignedTicket = await this._transactions.runInTransaction(async (session) => {
        const slot = await this._workloads.tryReserveSlot(
          adminId,
          settings.supportMaxActiveTicketsPerAdmin,
          false,
          session,
        );
        return slot ? this._tickets.assignUnassignedAtomically(ticketToAssign, snapshot.version, session) : null;
      });
      if (!assignedTicket) continue;

      await this._advanceCursorAndRecordActivity(assignedTicket.id ?? ticketId, poolKey, adminId);
      return RoundRobinAssignmentOutcome.ASSIGNED;
    }

    return RoundRobinAssignmentOutcome.NO_CAPACITY;
  }

  private async _advanceCursorAndRecordActivity(
    ticketId: string,
    poolKey: SupportRoutingPoolKey,
    adminId: string,
  ): Promise<void> {
    const activity = SupportTicketActivity.create({
      ticketId,
      activityType: SupportActivityType.TICKET_ASSIGNED,
      actorType: SupportSenderType.SYSTEM,
      summary: SUPPORT_ROUND_ROBIN_MESSAGES.ASSIGNED,
      metadata: { adminId, poolKey },
    });
    const [cursorUpdate, activityWrite] = await Promise.allSettled([
      this._pools.advanceCursor(poolKey, adminId),
      this._activities.append(activity),
    ]);
    if (cursorUpdate.status === 'rejected')
      this._logger.warn(SUPPORT_ROUND_ROBIN_MESSAGES.CURSOR_ADVANCE_FAILED(ticketId));
    if (activityWrite.status === 'rejected')
      this._logger.warn(SUPPORT_ROUND_ROBIN_MESSAGES.ACTIVITY_RECORD_FAILED(ticketId));
  }
}
