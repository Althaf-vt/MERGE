import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  REPORT_SANCTION_ENFORCEMENT_FAILED,
  ReportSanctionEnforcementFailedEvent,
} from '../../../../shared/domain/events/report-sanction-audit-events.contract';
import {
  IRecordAdminAuditLogUseCase,
  RECORD_ADMIN_AUDIT_LOG_USE_CASE,
} from '../interfaces/admin-audit.use-cases.interface';
import { AdminAuditDtoMapper } from '../mappers/admin-audit-dto.mapper';

@Injectable()
export class ReportSanctionAuditListener {
  constructor(@Inject(RECORD_ADMIN_AUDIT_LOG_USE_CASE) private readonly _recordAuditLog: IRecordAdminAuditLogUseCase) {}

  @OnEvent(REPORT_SANCTION_ENFORCEMENT_FAILED, { async: true, promisify: true, suppressErrors: false })
  public async recordSanctionFailure(event: ReportSanctionEnforcementFailedEvent): Promise<void> {
    await this._recordAuditLog.execute(AdminAuditDtoMapper.fromReportSanctionFailure(event));
  }
}
