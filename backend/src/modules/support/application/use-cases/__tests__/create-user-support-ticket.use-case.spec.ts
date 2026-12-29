import { Test } from '@nestjs/testing';
import { USER_MANAGEMENT_FACADE } from '../../../../users/application/interfaces/user-management-facade.interface';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel } from '../../../domain/enums/support.enums';
import { SUPPORT_DEFAULT_SLA_MINUTES } from '../../../domain/constants/support.constants';
import { SUBMIT_SUPPORT_TICKET_CORE_SERVICE } from '../../interfaces/support-ticket-intake.interface';
import { CreateUserSupportTicketUseCase } from '../create-user-support-ticket.use-case';

describe('CreateUserSupportTicketUseCase', () => {
  it('resolves requester email through the public user facade and maps the created ticket', async () => {
    const user = {
      id: 'user-1',
      email: 'user@example.com',
      accountStatus: 'ACTIVE' as const,
      kycCompleted: false,
      suspendedUntil: null,
      statusReason: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
    };
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-USER-1',
      userId: user.id,
      requesterEmail: user.email,
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'request-key',
      subject: 'Sign-in problem',
      description: 'I cannot sign in.',
      slaWindow: SUPPORT_DEFAULT_SLA_MINUTES.P3,
    });
    const users = { getUserById: jest.fn().mockResolvedValue(user) };
    const intake = { submit: jest.fn().mockResolvedValue({ ticket }) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateUserSupportTicketUseCase,
        { provide: USER_MANAGEMENT_FACADE, useValue: users },
        { provide: SUBMIT_SUPPORT_TICKET_CORE_SERVICE, useValue: intake },
      ],
    }).compile();

    const result = await moduleRef.get(CreateUserSupportTicketUseCase).execute({
      userId: user.id,
      idempotencyKey: 'request-key',
      content: { subject: 'Sign-in problem', description: 'I cannot sign in.' },
    });

    expect(users.getUserById).toHaveBeenCalledWith(user.id);
    expect(intake.submit).toHaveBeenCalledWith({
      userId: user.id,
      requesterEmail: user.email,
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'request-key',
      content: { subject: 'Sign-in problem', description: 'I cannot sign in.' },
      attachments: undefined,
    });
    expect(result).toMatchObject({ ticketCode: ticket.ticketCode, subject: ticket.subject });
    expect(result).not.toHaveProperty('requesterEmail');
  });
});
