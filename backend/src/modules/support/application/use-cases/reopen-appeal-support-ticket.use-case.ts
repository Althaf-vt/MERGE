import { Inject, Injectable } from '@nestjs/common';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { IReopenAppealSupportTicketUseCase } from '../interfaces/appeal-support-ticket.use-cases.interface';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../interfaces/appeal-support-ticket-access.interface';
import {
  IReopenSupportTicketUseCase,
  REOPEN_SUPPORT_TICKET_USE_CASE,
} from '../interfaces/reopen-support-ticket.use-case.interface';

@Injectable()
export class ReopenAppealSupportTicketUseCase implements IReopenAppealSupportTicketUseCase {
  constructor(
    @Inject(APPEAL_SUPPORT_TICKET_ACCESS_SERVICE) private readonly _appealAccess: IAppealSupportTicketAccessService,
    @Inject(REOPEN_SUPPORT_TICKET_USE_CASE) private readonly _reopen: IReopenSupportTicketUseCase,
  ) {}

  public async execute(ticketCode: string, trackingToken: string): Promise<SupportTicketLifecycleResult> {
    const ticket = await this._appealAccess.getAuthorizedTicket(ticketCode, trackingToken);
    return this._reopen.execute(ticket.id ?? '');
  }
}
