import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_TICKET_LIFECYCLE_TRANSACTION } from '../../interfaces/support-ticket-lifecycle-transaction.interface';
import { ReleaseAdminSupportTicketUseCase } from '../release-admin-support-ticket.use-case';

describe('ReleaseAdminSupportTicketUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  it('requires assignment permission and delegates the release transition', async () => {
    const created = SupportTicket.create({
      ticketCode: 'MRG-TKT-ADMIN-RELEASE',
      userId: 'user-1',
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'admin-release',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    const ticket = SupportTicket.restore({ ...created.toJSON(), id: ticketId });
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) };
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const lifecycle = {
      applyTransition: jest.fn((_id: string, transition: (current: SupportTicket) => void) => {
        transition(ticket);
        return Promise.resolve({
          ticketId,
          status: ticket.status,
          assignment: ticket.assignment.toJSON(),
          version: ticket.version,
          drainPool: null,
        });
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReleaseAdminSupportTicketUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_TICKET_LIFECYCLE_TRANSACTION, useValue: lifecycle },
      ],
    }).compile();
    const transition = jest.spyOn(ticket, 'releaseAssignment').mockImplementation(() => undefined);

    await moduleRef.get(ReleaseAdminSupportTicketUseCase).execute({ ticketId, adminId: 'admin-1' });

    expect(authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_ASSIGN],
    });
    expect(lifecycle.applyTransition).toHaveBeenCalledWith(ticketId, expect.any(Function));
    expect(transition).toHaveBeenCalledTimes(1);
  });
});
