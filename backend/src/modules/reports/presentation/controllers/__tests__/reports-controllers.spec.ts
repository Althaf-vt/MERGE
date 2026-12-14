import 'reflect-metadata';
import { AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { RESPONSE_MESSAGES } from '../../../../../shared/presentation/constants/response-messages.constant';
import { ResolveReportDto } from '../../../application/dtos/admin-report.dto';
import { CreateReportDto } from '../../../application/dtos/create-report.dto';
import {
  IClaimReportUseCase,
  ICreateReportUseCase,
  IGetAdminReportDetailUseCase,
  IGetAdminReportsUseCase,
  IReleaseReportClaimUseCase,
  IResolveReportUseCase,
  ITakeoverReportClaimUseCase,
} from '../../../application/interfaces/report-use-cases.interface';
import { ReportResolutionDecision, ReportSanctionAction } from '../../../domain/enums/report.enums';
import { AdminReportsController } from '../admin-reports.controller';
import { UserReportsController } from '../user-reports.controller';

describe('Report Controllers', () => {
  it('delegates createReport and returns APPENDED vs SUBMITTED message', async () => {
    const executeMock = jest.fn().mockResolvedValue({
      report: { id: 'rpt-1' },
      appendedToExisting: true,
      blockedUser: false,
    });
    const useCase: jest.Mocked<ICreateReportUseCase> = { execute: executeMock };
    const controller = new UserReportsController(useCase);

    const req = {
      user: { userId: 'user-1', email: 'u@example.com', role: 'USER' },
    } as AuthenticatedRequest;
    const dto = new CreateReportDto();

    const response = await controller.createReport(req, dto, []);
    expect(response.success).toBe(true);
    expect(response.message).toBe(RESPONSE_MESSAGES.REPORTS.APPENDED);
    expect(executeMock).toHaveBeenCalledWith({
      reporterId: 'user-1',
      dto,
      evidenceBuffers: [],
    });
  });

  it('delegates admin claim and resolve endpoints with Super Admin role flag', async () => {
    const getQueueMock: jest.Mocked<IGetAdminReportsUseCase> = { execute: jest.fn() };
    const getDetailMock: jest.Mocked<IGetAdminReportDetailUseCase> = { execute: jest.fn() };
    const claimExecuteMock = jest.fn().mockResolvedValue({ id: 'rpt-1' });
    const claimMock: jest.Mocked<IClaimReportUseCase> = { execute: claimExecuteMock };
    const releaseMock: jest.Mocked<IReleaseReportClaimUseCase> = { execute: jest.fn() };
    const takeoverMock: jest.Mocked<ITakeoverReportClaimUseCase> = { execute: jest.fn() };
    const resolveExecuteMock = jest.fn().mockResolvedValue({
      report: { id: 'rpt-1' },
      bulkClosedReportIds: [],
      appliedSanction: ReportSanctionAction.WARN,
    });
    const resolveMock: jest.Mocked<IResolveReportUseCase> = { execute: resolveExecuteMock };

    const controller = new AdminReportsController(
      getQueueMock,
      getDetailMock,
      claimMock,
      releaseMock,
      takeoverMock,
      resolveMock,
    );

    const req = {
      user: { userId: 'super-1', email: 's@example.com', role: AdminRole.SUPER_ADMIN },
    } as AuthenticatedRequest;

    const claimResponse = await controller.claimReport('rpt-1', req);
    expect(claimResponse.message).toBe(RESPONSE_MESSAGES.ADMIN.REPORTS.CLAIMED);
    expect(claimExecuteMock).toHaveBeenCalledWith({
      reportId: 'rpt-1',
      adminId: 'super-1',
      isSuperAdmin: true,
    });

    const resolveDto = new ResolveReportDto();
    resolveDto.decision = ReportResolutionDecision.SANCTION;
    resolveDto.actionTaken = ReportSanctionAction.WARN;
    resolveDto.moderationNote = 'Warning issued';

    const resolveResponse = await controller.resolveReport('rpt-1', req, resolveDto);
    expect(resolveResponse.message).toBe(RESPONSE_MESSAGES.ADMIN.REPORTS.SANCTION_APPLIED);
  });
});
