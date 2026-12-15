import { ADMIN_POLICY } from '../../../domain/constants/admin.constants';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import {
  GetAdminAuditLogsFilters,
  IAdminAuditLogRepository,
  PaginatedAdminAuditLogsResult,
} from '../../../domain/interfaces/admin-audit-log-repository.interface';
import {
  GetAdminsFilters,
  IAdminRepository,
  PaginatedAdminsResult,
} from '../../../domain/interfaces/admin-repository.interface';
import { GetAdminTeamAuditMetricsUseCase } from '../get-admin-team-audit-metrics.use-case';

describe('GetAdminTeamAuditMetricsUseCase', () => {
  const range = {
    startDate: new Date('2026-12-01T00:00:00.000Z'),
    endDate: new Date('2026-12-15T23:59:59.999Z'),
  };

  it('aggregates admin counts, available support admins, and audit events in range', async () => {
    const findAllAdminsMock = jest.fn<Promise<PaginatedAdminsResult>, [GetAdminsFilters]>((filters) => {
      const base = {
        data: [] as AdminAggregate[],
        page: ADMIN_POLICY.COUNT_ONLY_PAGE,
        limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
      };
      if (filters.status === AdminStatus.ACTIVE) return Promise.resolve({ ...base, total: 6 });
      if (filters.status === AdminStatus.INVITED) return Promise.resolve({ ...base, total: 2 });
      if (filters.status === AdminStatus.SUSPENDED) return Promise.resolve({ ...base, total: 1 });
      return Promise.resolve({ ...base, total: 9 });
    });

    const findAvailableSupportAdminsMock = jest.fn<Promise<AdminAggregate[]>, []>().mockResolvedValue([]);

    const mockAdminRepo: Pick<IAdminRepository, 'findAllPaginated' | 'findAvailableSupportAdmins'> = {
      findAllPaginated: findAllAdminsMock,
      findAvailableSupportAdmins: findAvailableSupportAdminsMock,
    };

    const findAuditLogsMock = jest.fn<Promise<PaginatedAdminAuditLogsResult>, [GetAdminAuditLogsFilters]>(() =>
      Promise.resolve({
        data: [],
        total: 48,
        page: ADMIN_POLICY.COUNT_ONLY_PAGE,
        limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
      }),
    );

    const mockAuditRepo: Pick<IAdminAuditLogRepository, 'findAllPaginated'> = {
      findAllPaginated: findAuditLogsMock,
    };

    const useCase = new GetAdminTeamAuditMetricsUseCase(
      mockAdminRepo as IAdminRepository,
      mockAuditRepo as IAdminAuditLogRepository,
    );

    const result = await useCase.execute(range);

    expect(result).toEqual({
      totalAdmins: 9,
      activeAdmins: 6,
      invitedAdmins: 2,
      suspendedAdmins: 1,
      supportAvailableAdmins: 0,
      auditEventsInRange: 48,
    });
    expect(findAuditLogsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        page: ADMIN_POLICY.COUNT_ONLY_PAGE,
        limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
        startDate: range.startDate,
        endDate: range.endDate,
      }),
    );
  });
});
