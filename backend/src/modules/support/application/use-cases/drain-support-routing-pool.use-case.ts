import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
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
    @Inject(ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE)
    private readonly _roundRobin: IAssignSupportTicketRoundRobinUseCase,
  ) {}

  public async execute(poolKey: SupportRoutingPoolKey, limit: number): Promise<SupportRoutingPoolDrainResult> {
    if (!Number.isSafeInteger(limit) || limit <= 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_ROUTING_DRAIN_LIMIT);
    }

    const candidates = await this._tickets.findUnassignedForPool(poolKey, limit);
    let assignedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    for (const candidate of candidates) {
      const ticketId = candidate.id;
      if (!ticketId) {
        skippedCount += 1;
        continue;
      }

      try {
        const outcome = await this._roundRobin.execute(ticketId, poolKey);
        switch (outcome) {
          case RoundRobinAssignmentOutcome.NO_CAPACITY:
            return { assignedCount, skippedCount, failedCount, stoppedForCapacity: true };
          case RoundRobinAssignmentOutcome.ASSIGNED:
            assignedCount += 1;
            break;
          case RoundRobinAssignmentOutcome.NOT_ROUTABLE:
          case RoundRobinAssignmentOutcome.CONTENDED:
            skippedCount += 1;
            break;
        }
      } catch {
        failedCount += 1;
        this._logger.warn(SUPPORT_ERROR_MESSAGES.ROUTING_DRAIN_ASSIGNMENT_FAILED(ticketId, poolKey));
      }
    }

    return { assignedCount, skippedCount, failedCount, stoppedForCapacity: false };
  }
}
