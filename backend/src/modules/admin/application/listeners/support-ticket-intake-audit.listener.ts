import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  SUPPORT_TICKET_INTAKE_COMMITTED,
  SupportTicketIntakeCommittedEvent,
} from '../../../../shared/domain/events/support-ticket-intake-audit-events.contract';
import {
  IRecordAdminAuditLogUseCase,
  RECORD_ADMIN_AUDIT_LOG_USE_CASE,
} from '../interfaces/admin-audit.use-cases.interface';
import { AdminAuditDtoMapper } from '../mappers/admin-audit-dto.mapper';

@Injectable()
export class SupportTicketIntakeAuditListener {
  constructor(@Inject(RECORD_ADMIN_AUDIT_LOG_USE_CASE) private readonly _recordAuditLog: IRecordAdminAuditLogUseCase) {}

  @OnEvent(SUPPORT_TICKET_INTAKE_COMMITTED, { async: true, promisify: true, suppressErrors: false })
  public async recordTicketIntake(event: SupportTicketIntakeCommittedEvent): Promise<void> {
    await this._recordAuditLog.execute(AdminAuditDtoMapper.fromSupportTicketIntake(event));
  }
}
