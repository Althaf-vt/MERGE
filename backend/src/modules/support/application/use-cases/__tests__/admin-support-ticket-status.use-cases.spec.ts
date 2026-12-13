import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, TicketPriority } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_TICKET_LIFECYCLE_TRANSACTION } from '../../interfaces/support-ticket-lifecycle-transaction.interface';
import { MarkWaitingInternalSupportTicketUseCase } from '../mark-waiting-internal-support-ticket.use-case';
import { RequestInfoAdminSupportTicketUseCase } from '../request-info-admin-support-ticket.use-case';
import { ResolveAdminSupportTicketUseCase } from '../resolve-admin-support-ticket.use-case';

describe('admin support ticket status use cases', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  function makeTicket(priority = TicketPriority.P2): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-ADMIN-STATUS',
      userId: 'user-1',
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'admin-status',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId, priority });
  }

  async function createFixture(ticket = makeTicket()) {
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
        RequestInfoAdminSupportTicketUseCase,
        MarkWaitingInternalSupportTicketUseCase,
        ResolveAdminSupportTicketUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_TICKET_LIFECYCLE_TRANSACTION, useValue: lifecycle },
      ],
    }).compile();

    return {
      authorization,
      tickets,
      lifecycle,
      requestInfo: moduleRef.get(RequestInfoAdminSupportTicketUseCase),
      markWaitingInternal: moduleRef.get(MarkWaitingInternalSupportTicketUseCase),
      resolve: moduleRef.get(ResolveAdminSupportTicketUseCase),
      ticket,
    };
  }

  it('authorizes and delegates the request-information transition', async () => {
    const fixture = await createFixture();
    const transition = jest.spyOn(fixture.ticket, 'requestUserInformation').mockImplementation(() => undefined);

    await fixture.requestInfo.execute({ ticketId, adminId: 'admin-1' });

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_MANAGE],
    });
    expect(fixture.lifecycle.applyTransition).toHaveBeenCalledWith(ticketId, expect.any(Function));
    expect(transition).toHaveBeenCalledTimes(1);
  });

  it('authorizes and delegates the internal-wait transition', async () => {
    const fixture = await createFixture();
    const transition = jest.spyOn(fixture.ticket, 'markWaitingForInternal').mockImplementation(() => undefined);

    await fixture.markWaitingInternal.execute({ ticketId, adminId: 'admin-1' });

    expect(fixture.lifecycle.applyTransition).toHaveBeenCalledWith(ticketId, expect.any(Function));
    expect(transition).toHaveBeenCalledTimes(1);
  });

  it('passes the resolution summary to the domain transition', async () => {
    const fixture = await createFixture();
    const transition = jest.spyOn(fixture.ticket, 'resolve').mockImplementation(() => undefined);

    await fixture.resolve.execute({ ticketId, adminId: 'admin-1', resolutionSummary: 'Issue resolved.' });

    expect(fixture.lifecycle.applyTransition).toHaveBeenCalledWith(ticketId, expect.any(Function));
    expect(transition).toHaveBeenCalledWith({ resolutionSummary: 'Issue resolved.' });
  });

  it('requires safety review and prevents transition when authorization is denied', async () => {
    const fixture = await createFixture(makeTicket(TicketPriority.P0));
    fixture.authorization.isAdminAuthorizedForSupport.mockResolvedValue(false);

    await expect(
      fixture.resolve.execute({ ticketId, adminId: 'admin-1', resolutionSummary: 'Resolved.' }),
    ).rejects.toMatchObject({
      message: SUPPORT_ERROR_MESSAGES.SAFETY_REVIEW_PERMISSION_REQUIRED,
    });

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_MANAGE, AdminPermission.SUPPORT_SAFETY_REVIEW],
    });
    expect(fixture.lifecycle.applyTransition).not.toHaveBeenCalled();
  });

  it('does not authorize or transition a missing ticket', async () => {
    const fixture = await createFixture();
    fixture.tickets.findById.mockResolvedValue(null);

    await expect(fixture.requestInfo.execute({ ticketId, adminId: 'admin-1' })).rejects.toThrow(
      SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND,
    );

    expect(fixture.authorization.isAdminAuthorizedForSupport).not.toHaveBeenCalled();
    expect(fixture.lifecycle.applyTransition).not.toHaveBeenCalled();
  });
});
