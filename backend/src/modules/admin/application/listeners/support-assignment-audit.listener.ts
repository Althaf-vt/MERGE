import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  SUPPORT_ASSIGNMENT_COMMITTED,
  SupportAssignmentCommittedEvent,
} from '../../../../shared/domain/events/support-assignment-events.contract';
import {
  IRecordAdminAuditLogUseCase,
  RECORD_ADMIN_AUDIT_LOG_USE_CASE,
} from '../interfaces/admin-audit.use-cases.interface';
import { AdminAuditDtoMapper } from '../mappers/admin-audit-dto.mapper';

@Injectable()
export class SupportAssignmentAuditListener {
  constructor(@Inject(RECORD_ADMIN_AUDIT_LOG_USE_CASE) private readonly _recordAuditLog: IRecordAdminAuditLogUseCase) {}

  @OnEvent(SUPPORT_ASSIGNMENT_COMMITTED, { async: true, promisify: true, suppressErrors: false })
  public async recordAssignment(event: SupportAssignmentCommittedEvent): Promise<void> {
    await this._recordAuditLog.execute(AdminAuditDtoMapper.fromSupportAssignment(event));
  }
}
