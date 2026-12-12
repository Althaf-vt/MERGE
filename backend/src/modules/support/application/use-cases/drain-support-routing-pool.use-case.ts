import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { SupportRoutingPosition } from '../../domain/interfaces/support-routing-position.types';
import {
  ISupportRoutingProgressRepository,
  SUPPORT_ROUTING_PROGRESS_REPOSITORY,
} from '../../domain/interfaces/support-routing-progress.interface';
import {
  ISupportRoutingPoolTicketReader,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE,
  IAssignSupportTicketRoundRobinUseCase,
  RoundRobinAssignmentOutcome,
} from '../interfaces/assign-support-ticket-round-robin.use-case.interface';
import {
  IDrainSupportRoutingPoolUseCase,
  SupportRoutingPoolDrainResult,
} from '../interfaces/drain-support-routing-pool.use-case.interface';

@Injectable()
export class DrainSupportRoutingPoolUseCase implements IDrainSupportRoutingPoolUseCase {
  private readonly _logger = new Logger(DrainSupportRoutingPoolUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportRoutingPoolTicketReader,
    @Inject(SUPPORT_ROUTING_PROGRESS_REPOSITORY) private readonly _progress: ISupportRoutingProgressRepository,
    @Inject(ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE)
    private readonly _roundRobin: IAssignSupportTicketRoundRobinUseCase,
  ) {}

  public async execute(poolKey: SupportRoutingPoolKey, limit: number): Promise<SupportRoutingPoolDrainResult> {
    if (!Number.isSafeInteger(limit) || limit <= 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_ROUTING_DRAIN_LIMIT);
    }

    const progress = await this._progress.findOrInitializeByPoolKey(poolKey);
    const page = await this._tickets.findUnassignedPageForPool(poolKey, limit, progress.position ?? undefined);

    let assignedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let lastConsumedPosition: SupportRoutingPosition | null = null;

    for (const candidate of page.candidates) {
      const ticketId = candidate.id;
      if (!ticketId) {
        skippedCount += 1;
        continue;
      }

      try {
        const outcome = await this._roundRobin.execute(ticketId, poolKey);
        if (outcome === RoundRobinAssignmentOutcome.NO_CAPACITY) {
          if (lastConsumedPosition) {
            await this._progress.checkpointIfVersionMatches(poolKey, progress.version, lastConsumedPosition);
          }
          return { assignedCount, skippedCount, failedCount, stoppedForCapacity: true };
        }
        if (outcome === RoundRobinAssignmentOutcome.ASSIGNED) {
          assignedCount += 1;
        } else {
          skippedCount += 1;
        }
      } catch {
        failedCount += 1;
        this._logger.warn(SUPPORT_ERROR_MESSAGES.ROUTING_DRAIN_ASSIGNMENT_FAILED(ticketId, poolKey));
      }

      lastConsumedPosition = this._toPosition(candidate);
    }

    if (page.nextPosition) {
      await this._progress.checkpointIfVersionMatches(poolKey, progress.version, page.nextPosition);
    } else if (progress.position) {
      await this._progress.resetIfVersionMatches(poolKey, progress.version);
    }

    return { assignedCount, skippedCount, failedCount, stoppedForCapacity: false };
  }

  private _toPosition(ticket: SupportTicket): SupportRoutingPosition | null {
    if (!ticket.id) return null;
    return {
      effectivePriorityScore: ticket.effectivePriorityScore,
      slaBreached: ticket.sla.slaBreached,
      resolutionDueAt: ticket.sla.resolutionDueAt,
      createdAt: ticket.createdAt,
      ticketId: ticket.id,
    };
  }
}
