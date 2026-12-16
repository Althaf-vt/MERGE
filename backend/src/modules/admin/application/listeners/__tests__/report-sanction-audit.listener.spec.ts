jest.mock('@nestjs/event-emitter', () => ({
  OnEvent: () => () => undefined,
}));

import {
  REPORT_SANCTION_ENFORCEMENT_FAILED,
  REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
} from '../../../../../shared/domain/events/report-sanction-audit-events.contract';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { IRecordAdminAuditLogUseCase } from '../../interfaces/admin-audit.use-cases.interface';
import { ReportSanctionAuditListener } from '../report-sanction-audit.listener';

describe('ReportSanctionAuditListener', () => {
  it('records REPORT_SANCTION_FAILED in Admin when sanction enforcement fails post-commit', async () => {
    const recordExecuteMock = jest.fn().mockResolvedValue(undefined);
    const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordExecuteMock };
    const listener = new ReportSanctionAuditListener(recordUseCase);
    const occuredOn = new Date('2026-12-16T00:00:00.000Z');

    await listener.recordSanctionFailure({
      eventName: REPORT_SANCTION_ENFORCEMENT_FAILED,
      occuredOn,
      reportId: 'rpt-11',
      adminId: 'admin-1',
      sanction: 'SUSPEND',
      enforcementOutcome: REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
      bulkClosedReportIds: ['rpt-12'],
    });

    expect(recordExecuteMock).toHaveBeenCalledWith({
      adminId: 'admin-1',
      action: AdminAuditAction.REPORT_SANCTION_FAILED,
      resourceType: AdminAuditResourceType.REPORT,
      resourceId: 'rpt-11',
      details: {
        sanction: 'SUSPEND',
        enforcementOutcome: REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
        bulkClosedReportIds: ['rpt-12'],
        bulkClosedCount: 1,
      },
      createdAt: occuredOn,
    });
  });
});
