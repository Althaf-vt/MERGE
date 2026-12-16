import { AdminAuditLogResponseDto, RecordAdminAuditLogDto } from '../dtos/admin-audit-log.dto';

export const ADMIN_AUDIT_FACADE = 'ADMIN_AUDIT_FACADE';

export interface IAdminAuditFacade {
  recordAuditLog(dto: RecordAdminAuditLogDto): Promise<AdminAuditLogResponseDto>;
}
