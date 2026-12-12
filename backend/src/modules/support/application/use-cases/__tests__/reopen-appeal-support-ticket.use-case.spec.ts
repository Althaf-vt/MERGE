import { Test } from '@nestjs/testing';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel } from '../../../domain/enums/support.enums';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../../interfaces/appeal-support-ticket-access.interface';
import { REOPEN_SUPPORT_TICKET_USE_CASE } from '../../interfaces/reopen-support-ticket.use-case.interface';
import { SupportTicketDtoMapper } from '../../mappers/support-ticket-dto.mapper';
import { ReopenAppealSupportTicketUseCase } from '../reopen-appeal-support-ticket.use-case';

describe('ReopenAppealSupportTicketUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const ticketCode = 'MRG-TKT-APPEAL';

  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode,
      userId: null,
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.PUBLIC_OTP,
      idempotencyKey: 'appeal-request',
      subject: 'Appeal request',
      description: 'Please review this appeal.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  it('delegates an authorized appeal reopen to the existing 7-day lifecycle use case', async () => {
    const ticket = makeTicket();
    const reopen = { execute: jest.fn().mockResolvedValue(SupportTicketDtoMapper.toLifecycleResult(ticket, null)) };
    const appealAccess: IAppealSupportTicketAccessService = {
      getAuthorizedTicket: jest.fn().mockResolvedValue(ticket),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReopenAppealSupportTicketUseCase,
        { provide: APPEAL_SUPPORT_TICKET_ACCESS_SERVICE, useValue: appealAccess },
        { provide: REOPEN_SUPPORT_TICKET_USE_CASE, useValue: reopen },
      ],
    }).compile();

    await moduleRef.get(ReopenAppealSupportTicketUseCase).execute(ticketCode, 'tracking-token');

    expect(reopen.execute).toHaveBeenCalledWith(ticketId);
  });
});
