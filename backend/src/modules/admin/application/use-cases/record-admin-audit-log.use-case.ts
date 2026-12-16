import { Inject, Injectable, Optional } from '@nestjs/common';
import { ADMIN_AUDIT_SYSTEM_ACTOR } from '../../domain/constants/admin-audit.constants';
import { AdminAuditLog } from '../../domain/entities/admin-audit-log.entity';
import {
  ADMIN_AUDIT_LOG_REPOSITORY,
  IAdminAuditLogWriter,
} from '../../domain/interfaces/admin-audit-log-repository.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { AdminAuditLogResponseDto, RecordAdminAuditLogDto } from '../dtos/admin-audit-log.dto';
import { IRecordAdminAuditLogUseCase } from '../interfaces/admin-audit.use-cases.interface';
import { AdminAuditDtoMapper } from '../mappers/admin-audit-dto.mapper';

@Injectable()
export class RecordAdminAuditLogUseCase implements IRecordAdminAuditLogUseCase {
  constructor(
    @Inject(ADMIN_AUDIT_LOG_REPOSITORY)
    private readonly _auditLogRepository: IAdminAuditLogWriter,
    @Optional()
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository?: Pick<IAdminRepository, 'findByIds'>,
  ) {}

  async execute(dto: RecordAdminAuditLogDto): Promise<AdminAuditLogResponseDto> {
    const createProps = AdminAuditDtoMapper.toCreateProps(dto);
    const needsAdminEnrichment =
      Boolean(this._adminRepository) &&
      Boolean(createProps.adminId) &&
      createProps.adminId !== ADMIN_AUDIT_SYSTEM_ACTOR.ADMIN_ID &&
      (!createProps.adminName?.trim() || !createProps.adminEmail?.trim());

    if (needsAdminEnrichment && this._adminRepository) {
      const [admin] = await this._adminRepository.findByIds([createProps.adminId]);
      if (admin) {
        createProps.adminName = createProps.adminName?.trim() || admin.fullName;
        createProps.adminEmail = createProps.adminEmail?.trim() || admin.email.getValue();
      }
    }

    const auditLog = AdminAuditLog.create(createProps);

    const savedLog = await this._auditLogRepository.save(auditLog);
    return AdminAuditDtoMapper.toResponseDto(savedLog);
  }
}
