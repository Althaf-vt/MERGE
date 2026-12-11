import { Inject, Injectable } from '@nestjs/common';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { IReleaseSupportTicketAssignmentUseCase } from '../interfaces/release-support-ticket-assignment.use-case.interface';
import {
  ISupportTicketLifecycleTransaction,
  SUPPORT_TICKET_LIFECYCLE_TRANSACTION,
} from '../interfaces/support-ticket-lifecycle-transaction.interface';

@Injectable()
export class ReleaseSupportTicketAssignmentUseCase implements IReleaseSupportTicketAssignmentUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_LIFECYCLE_TRANSACTION) private readonly _lifecycle: ISupportTicketLifecycleTransaction,
  ) {}

  public execute(ticketId: string): Promise<SupportTicketLifecycleResult> {
    return this._lifecycle.applyTransition(ticketId, (ticket) => ticket.releaseAssignment());
  }
}
