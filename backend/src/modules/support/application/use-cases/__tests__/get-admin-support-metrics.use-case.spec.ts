import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { GetAdminSupportMetricsUseCase } from '../get-admin-support-metrics.use-case';

describe('GetAdminSupportMetricsUseCase', () => {
  it('requires supervisor and safety permissions before returning global metrics', async () => {
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) };
    const metrics = {
      totalTicketCount: 1,
      responseTimesByPriorityAndCategory: [],
      slaBreachCount: 0,
      activeEscalationCount: 0,
      unassignedBacklogCount: 1,
      oldestWaitingTicketAgeMs: null,
      activeWorkloadByAdmin: [],
      classificationPendingCount: 0,
      manualTriageCount: 0,
      humanOverrideCount: 0,
      reopenedTicketCount: 0,
    };
    const tickets = { getOperationalMetrics: jest.fn().mockResolvedValue(metrics) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAdminSupportMetricsUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
      ],
    }).compile();
    const from = new Date('2026-12-01T00:00:00.000Z');
    const to = new Date('2026-12-13T00:00:00.000Z');

    await expect(moduleRef.get(GetAdminSupportMetricsUseCase).execute('supervisor-1', { from, to })).resolves.toEqual(
      metrics,
    );
    expect(authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'supervisor-1',
      requiredPermissions: [
        AdminPermission.SUPPORT_VIEW,
        AdminPermission.SUPPORT_ASSIGN,
        AdminPermission.SUPPORT_SAFETY_REVIEW,
      ],
    });
    expect(tickets.getOperationalMetrics).toHaveBeenCalledWith(
      expect.objectContaining({
        from,
        to,
      }),
    );

    authorization.isAdminAuthorizedForSupport.mockResolvedValue(false);
    await expect(moduleRef.get(GetAdminSupportMetricsUseCase).execute('admin-1', { from, to })).rejects.toMatchObject({
      message: SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN,
    });
    expect(tickets.getOperationalMetrics).toHaveBeenCalledTimes(1);
  });
});
