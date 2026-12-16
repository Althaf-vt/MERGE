import { DomainEvent } from './domain-events.interface';

export const REPORT_SANCTION_ENFORCEMENT_FAILED = 'report.sanction.enforcement.failed';
export const REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED = 'FAILED' as const;

export type ReportSanctionAuditType = 'WARN' | 'SUSPEND' | 'BAN';

export interface ReportSanctionEnforcementFailedEvent extends DomainEvent {
  readonly eventName: typeof REPORT_SANCTION_ENFORCEMENT_FAILED;
  readonly reportId: string;
  readonly adminId: string;
  readonly sanction: ReportSanctionAuditType;
  readonly enforcementOutcome: typeof REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED;
  readonly bulkClosedReportIds: readonly string[];
}
