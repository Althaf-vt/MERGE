import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import {
  ADMIN_SUPPORT_FACADE,
  SupportAdminAuthorizationQuery,
} from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { AdminSupportQueueView, SubmissionChannel } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { GetAdminSupportQueueUseCase } from '../get-admin-support-queue.use-case';

describe('GetAdminSupportQueueUseCase', () => {
  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-ADMIN-QUERY',
      userId: 'user-1',
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'admin-query',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: '507f1f77bcf86cd799439011' });
  }

  it('uses live safety and triage permissions to filter queue results', async () => {
    const authorization = {
      isAdminAuthorizedForSupport: jest.fn(({ requiredPermissions }: SupportAdminAuthorizationQuery) =>
        Promise.resolve(
          !requiredPermissions.includes(AdminPermission.SUPPORT_SAFETY_REVIEW) &&
            !requiredPermissions.includes(AdminPermission.SUPPORT_TRIAGE),
        ),
      ),
    };
    const tickets = {
      findAdminQueuePage: jest.fn().mockResolvedValue({
        items: [makeTicket()],
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      }),
      countAdminQueueViews: jest.fn().mockResolvedValue({
        [AdminSupportQueueView.ALL]: 1,
        [AdminSupportQueueView.UNASSIGNED]: 1,
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAdminSupportQueueUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
      ],
    }).compile();
    const useCase = moduleRef.get(GetAdminSupportQueueUseCase);

    const result = await useCase.execute('admin-1', { page: 1, limit: 20, view: AdminSupportQueueView.ALL });

    expect(result.viewCounts).toEqual({
      [AdminSupportQueueView.ALL]: 1,
      [AdminSupportQueueView.UNASSIGNED]: 1,
    });
    expect(tickets.findAdminQueuePage).toHaveBeenCalledWith(
      expect.objectContaining({ adminId: 'admin-1', canReviewSafety: false, canTriage: false }),
    );
    expect(tickets.countAdminQueueViews).toHaveBeenCalledWith(
      expect.objectContaining({ adminId: 'admin-1', canReviewSafety: false, canTriage: false }),
    );

    await expect(
      useCase.execute('admin-1', { page: 1, limit: 20, view: AdminSupportQueueView.ESCALATED_SAFETY }),
    ).rejects.toMatchObject({ message: SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN });
    await expect(
      useCase.execute('admin-1', { page: 1, limit: 20, view: AdminSupportQueueView.NEEDS_MANUAL_TRIAGE }),
    ).rejects.toMatchObject({ message: SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN });
    expect(tickets.findAdminQueuePage).toHaveBeenCalledTimes(1);
  });

  it('rejects admins without live support:view permission', async () => {
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(false) };
    const tickets = { findAdminQueuePage: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAdminSupportQueueUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
      ],
    }).compile();

    await expect(
      moduleRef.get(GetAdminSupportQueueUseCase).execute('admin-1', {
        page: 1,
        limit: 20,
        view: AdminSupportQueueView.ALL,
      }),
    ).rejects.toMatchObject({ message: SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN });
    expect(tickets.findAdminQueuePage).not.toHaveBeenCalled();
  });
});
