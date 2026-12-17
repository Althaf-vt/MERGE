import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_AUDIT_QUERY_LIMITS } from '../../domain/constants/admin-audit.constants';
import { AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import {
  ADMIN_AUDIT_LOG_REPOSITORY,
  IAdminAuditLogRepository,
} from '../../domain/interfaces/admin-audit-log-repository.interface';
import {
  IKycEscalationTaskRepository,
  KYC_ESCALATION_TASK_REPOSITORY,
} from '../../domain/interfaces/kyc-escalation-task-repository.interface';
import {
  IModerationLogRepository,
  MODERATION_LOG_REPOSITORY,
} from '../../domain/interfaces/moderation-log-repository.interface';
import {
  IPhotoVerificationTaskRepository,
  PHOTO_VERIFICATION_TASK_REPOSITORY,
} from '../../domain/interfaces/photo-verification-task-repository.interface';
import { AdminUserActivitySnapshotDto } from '../interfaces/admin-user-activity-facade.interface';
import { IGetAdminUserActivityUseCase } from '../interfaces/get-admin-user-activity.use-case.interface';
import { AdminAuditDtoMapper } from '../mappers/admin-audit-dto.mapper';
import { AdminUserActivityFacadeMapper } from '../mappers/admin-user-activity-facade.mapper';
import { KycEscalationDtoMapper } from '../mappers/kyc-escalation-dto.mapper';
import { ModerationLogDtoMapper } from '../mappers/moderation-log-dto.mapper';
import { PhotoTaskDtoMapper } from '../mappers/photo-task-dto.mapper';

@Injectable()
export class GetAdminUserActivityUseCase implements IGetAdminUserActivityUseCase {
  constructor(
    @Inject(MODERATION_LOG_REPOSITORY)
    private readonly _moderationLogRepository: IModerationLogRepository,
    @Inject(ADMIN_AUDIT_LOG_REPOSITORY)
    private readonly _adminAuditLogRepository: IAdminAuditLogRepository,
    @Inject(KYC_ESCALATION_TASK_REPOSITORY)
    private readonly _kycEscalationTaskRepository: IKycEscalationTaskRepository,
    @Inject(PHOTO_VERIFICATION_TASK_REPOSITORY)
    private readonly _photoVerificationTaskRepository: IPhotoVerificationTaskRepository,
  ) {}

  async execute(
    userId: string,
    limit: number = ADMIN_AUDIT_QUERY_LIMITS.DEFAULT_LIMIT,
  ): Promise<AdminUserActivitySnapshotDto> {
    const safeLimit = Number.isFinite(limit) ? limit : ADMIN_AUDIT_QUERY_LIMITS.DEFAULT_LIMIT;
    const boundedLimit = Math.min(
      Math.max(ADMIN_AUDIT_QUERY_LIMITS.MIN_LIMIT, Math.floor(safeLimit)),
      ADMIN_AUDIT_QUERY_LIMITS.MAX_LIMIT,
    );

    const [moderationLogs, auditResult, kycTasks, photoTasks] = await Promise.all([
      this._moderationLogRepository.findByUserId(userId),
      this._adminAuditLogRepository.findByResource(
        AdminAuditResourceType.USER,
        userId,
        ADMIN_AUDIT_QUERY_LIMITS.MIN_PAGE,
        boundedLimit,
      ),
      this._kycEscalationTaskRepository.findByTargetUserId(userId, boundedLimit),
      this._photoVerificationTaskRepository.findByTargetUserId(userId, boundedLimit),
    ]);

    return AdminUserActivityFacadeMapper.toSnapshotDto(
      ModerationLogDtoMapper.toUserActivityDtoList(moderationLogs.slice(0, boundedLimit)),
      AdminAuditDtoMapper.toUserActivityDtoList(auditResult.data),
      KycEscalationDtoMapper.toUserActivityDtoList(kycTasks),
      PhotoTaskDtoMapper.toUserActivityDtoList(photoTasks),
    );
  }
}
