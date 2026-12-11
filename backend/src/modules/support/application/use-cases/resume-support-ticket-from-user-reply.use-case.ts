import { Inject, Injectable } from '@nestjs/common';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { IResumeSupportTicketFromUserReplyUseCase } from '../interfaces/resume-support-ticket-from-user-reply.use-case.interface';
import {
  ISupportTicketLifecycleTransaction,
  SUPPORT_TICKET_LIFECYCLE_TRANSACTION,
} from '../interfaces/support-ticket-lifecycle-transaction.interface';

@Injectable()
export class ResumeSupportTicketFromUserReplyUseCase implements IResumeSupportTicketFromUserReplyUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_LIFECYCLE_TRANSACTION) private readonly _lifecycle: ISupportTicketLifecycleTransaction,
  ) {}

  public execute(ticketId: string): Promise<SupportTicketLifecycleResult> {
    return this._lifecycle.applyTransition(ticketId, (ticket) => ticket.resumeFromUserReply());
  }
}
