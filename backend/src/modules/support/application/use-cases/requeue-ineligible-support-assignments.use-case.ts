import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import {
  ISupportTicketRequeueRepository,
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
import { SupportRoutingPoolPermissionsPolicy } from '../../domain/policies/support-routing-pool-permissions.policy';
import {
  IRequeueIneligibleSupportAssignmentsUseCase,
  SupportAssignmentRequeueResult,
} from '../interfaces/requeue-ineligible-support-assignments.use-case.interface';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  IEnqueueSupportRoutingPoolDrainJob,
} from '../interfaces/support-job-queue.interface';

@Injectable()
export class RequeueIneligibleSupportAssignmentsUseCase implements IRequeueIneligibleSupportAssignmentsUseCase {
  private readonly _logger = new Logger(RequeueIneligibleSupportAssignmentsUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRequeueRepository,
    @Inject(SUPPORT_AGENT_WORKLOAD_REPOSITORY) private readonly _workloads: ISupportAgentWorkloadSlotCommands,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drains: IEnqueueSupportRoutingPoolDrainJob,
  ) {}

  public async execute(adminId: string): Promise<SupportAssignmentRequeueResult> {
    const assignedTickets = await this._tickets.findNonTerminalAssignedToAdmin(adminId);
    const authorizationCache = new Map<string, Promise<boolean>>();
    const affectedPools = new Set<SupportRoutingPoolKey>();
    let releasedCount = 0;
    let preservedCount = 0;

    for (const ticket of assignedTickets) {
      const ticketId = ticket.id;
      if (!ticketId) continue;

      if (await this._isAuthorizedForTicket(adminId, ticket, authorizationCache)) {
        preservedCount += 1;
        continue;
      }

      try {
        const saved = await this._releaseIfStillIneligible(ticketId, adminId);
        if (!saved) continue;
        releasedCount += 1;
        const poolKey = saved.getRoundRobinRoutingPool();
        if (poolKey) affectedPools.add(poolKey);
      } catch {
        this._logger.warn(SUPPORT_ERROR_MESSAGES.ELIGIBILITY_REQUEUE_FAILED(ticketId, adminId));
      }
    }

    const drainedPools = [...affectedPools];
    for (const poolKey of drainedPools) {
      try {
        await this._drains.enqueuePoolDrain(poolKey);
      } catch {
        this._logger.warn(SUPPORT_ERROR_MESSAGES.POST_COMMIT_DRAIN_ENQUEUE_FAILED(poolKey));
      }
    }

    return { releasedCount, preservedCount, drainedPools };
  }

  private _isAuthorizedForTicket(
    adminId: string,
    ticket: SupportTicket,
    cache: Map<string, Promise<boolean>>,
  ): Promise<boolean> {
    const requiredPermissions =
      ticket.getAssignmentPermissions() ??
      SupportRoutingPoolPermissionsPolicy.requiredForPool(SupportRoutingPoolKey.GENERAL);
    const cacheKey = [...requiredPermissions].sort().join('|');
    let pending = cache.get(cacheKey);
    if (!pending) {
      pending = this._admins.isAdminAuthorizedForSupport({ adminId, requiredPermissions });
      cache.set(cacheKey, pending);
    }
    return pending;
  }

  private _releaseIfStillIneligible(ticketId: string, adminId: string): Promise<SupportTicket | null> {
    return this._transactions.runInTransaction(async (session) => {
      const latest = await this._tickets.findById(ticketId, session);
      if (!latest || latest.isTerminal() || !latest.assignment.isAssignedTo(adminId)) {
        return null;
      }

      const consumedSlot = latest.consumesAgentCapacity();
      const expectedVersion = latest.version;
      latest.releaseAssignment();

      if (consumedSlot && !(await this._workloads.releaseSlot(adminId, session))) {
        throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.PREVIOUS_WORKLOAD_SLOT_MISSING);
      }

      return this._tickets.saveWithOptimisticLock(latest, expectedVersion, session);
    });
  }
}
