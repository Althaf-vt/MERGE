import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { AdminStatus } from '../../domain/enums/admin.enums';
import {
  ADMIN_AUDIT_LOG_REPOSITORY,
  IAdminAuditLogRepository,
} from '../../domain/interfaces/admin-audit-log-repository.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { FacadeAdminDateRangeDto, FacadeAdminTeamAuditMetricsDto } from '../interfaces/admin-metrics-facade.interface';
import { IGetAdminTeamAuditMetricsUseCase } from '../interfaces/get-admin-team-audit-metrics.use-case.interface';
import { AdminTeamAuditMetricsDtoMapper } from '../mappers/admin-team-audit-metrics-dto.mapper';

@Injectable()
export class GetAdminTeamAuditMetricsUseCase implements IGetAdminTeamAuditMetricsUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(ADMIN_AUDIT_LOG_REPOSITORY)
    private readonly _adminAuditLogRepository: IAdminAuditLogRepository,
  ) {}

  async execute(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminTeamAuditMetricsDto> {
    const endDate = range ? new Date(range.endDate.getTime()) : new Date();
    const startDate = range
      ? new Date(range.startDate.getTime())
      : new Date(endDate.getTime() - ADMIN_POLICY.TEAM_AUDIT_DEFAULT_WINDOW_DAYS * ADMIN_POLICY.MS_PER_DAY);

    const [allAdmins, activeAdmins, invitedAdmins, suspendedAdmins, availableSupportAdmins, auditLogsInRange] =
      await Promise.all([
        this._adminRepository.findAllPaginated({
          page: ADMIN_POLICY.COUNT_ONLY_PAGE,
          limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
        }),
        this._adminRepository.findAllPaginated({
          page: ADMIN_POLICY.COUNT_ONLY_PAGE,
          limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
          status: AdminStatus.ACTIVE,
        }),
        this._adminRepository.findAllPaginated({
          page: ADMIN_POLICY.COUNT_ONLY_PAGE,
          limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
          status: AdminStatus.INVITED,
        }),
        this._adminRepository.findAllPaginated({
          page: ADMIN_POLICY.COUNT_ONLY_PAGE,
          limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
          status: AdminStatus.SUSPENDED,
        }),
        this._adminRepository.findAvailableSupportAdmins(),
        this._adminAuditLogRepository.findAllPaginated({
          page: ADMIN_POLICY.COUNT_ONLY_PAGE,
          limit: ADMIN_POLICY.COUNT_ONLY_LIMIT,
          startDate,
          endDate,
        }),
      ]);

    return AdminTeamAuditMetricsDtoMapper.toFacadeDto({
      totalAdmins: allAdmins.total,
      activeAdmins: activeAdmins.total,
      invitedAdmins: invitedAdmins.total,
      suspendedAdmins: suspendedAdmins.total,
      supportAvailableAdmins: availableSupportAdmins.length,
      auditEventsInRange: auditLogsInRange.total,
    });
  }
}
