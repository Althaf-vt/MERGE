import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import {
  IReopenSupportTicketUseCase,
  REOPEN_SUPPORT_TICKET_USE_CASE,
} from '../interfaces/reopen-support-ticket.use-case.interface';
import { IReopenUserSupportTicketUseCase } from '../interfaces/user-support-ticket.use-cases.interface';

@Injectable()
export class ReopenUserSupportTicketUseCase implements IReopenUserSupportTicketUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(REOPEN_SUPPORT_TICKET_USE_CASE) private readonly _reopen: IReopenSupportTicketUseCase,
  ) {}

  public async execute(userId: string, ticketId: string): Promise<SupportTicketLifecycleResult> {
    const ticket = await this._tickets.findById(ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    ticket.assertOwnedByUser(userId);

    return this._reopen.execute(ticketId);
  }
}
