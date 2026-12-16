import { Inject, Injectable } from '@nestjs/common';
import { AdminAuditLogResponseDto, RecordAdminAuditLogDto } from '../dtos/admin-audit-log.dto';
import { IAdminAuditFacade } from '../interfaces/admin-audit-facade.interface';
import {
  IRecordAdminAuditLogUseCase,
  RECORD_ADMIN_AUDIT_LOG_USE_CASE,
} from '../interfaces/admin-audit.use-cases.interface';

@Injectable()
export class AdminAuditFacade implements IAdminAuditFacade {
  constructor(
    @Inject(RECORD_ADMIN_AUDIT_LOG_USE_CASE)
    private readonly _recordAdminAuditLogUseCase: IRecordAdminAuditLogUseCase,
  ) {}

  async recordAuditLog(dto: RecordAdminAuditLogDto): Promise<AdminAuditLogResponseDto> {
    return this._recordAdminAuditLogUseCase.execute(dto);
  }
}
