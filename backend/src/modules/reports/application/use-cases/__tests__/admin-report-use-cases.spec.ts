import 'reflect-metadata';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IDomainEventPublisher } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import {
  REPORT_SANCTION_ENFORCEMENT_FAILED,
  REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
  ReportSanctionEnforcementFailedEvent,
} from '../../../../../shared/domain/events/report-sanction-audit-events.contract';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { IChatFacade } from '../../../../chat/application/interfaces/chat-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { IUserManagementFacade } from '../../../../users/application/interfaces/user-management-facade.interface';
import { Report } from '../../../domain/entities/report.entity';
import {
  ReportClaimStatus,
  ReporterTrustTier,
  ReportReason,
  ReportResolutionDecision,
  ReportSanctionAction,
  ReportSource,
  ReportStatus,
} from '../../../domain/enums/report.enums';
import { IReportRepository } from '../../../domain/interfaces/report-repository.interface';
import { ResolveReportDto } from '../../dtos/admin-report.dto';
import { IReportEvidenceStoragePort } from '../../interfaces/report-evidence-storage.port';
import { ClaimReportUseCase } from '../claim-report.use-case';
import { GetAdminReportDetailUseCase } from '../get-admin-report-detail.use-case';
import { GetAdminReportsUseCase } from '../get-admin-reports.use-case';
import { ReleaseReportClaimUseCase } from '../release-report-claim.use-case';
import { ResolveReportUseCase } from '../resolve-report.use-case';
import { TakeoverReportClaimUseCase } from '../takeover-report-claim.use-case';

describe('Admin Report Use Cases', () => {
  const baseDate = new Date('2026-12-14T10:00:00.000Z');

  const createRepoMock = () => {
    const claimAtomicallyMock = jest.fn();
    const saveResolutionWithBulkCloseMock = jest.fn();
    const repo: jest.Mocked<IReportRepository> = {
      create: jest.fn(),
      findById: jest.fn(),
      findPendingByReporterAndTarget: jest.fn(),
      appendEvidenceAtomically: jest.fn(),
      claimAtomically: claimAtomicallyMock,
      releaseClaimAtomically: jest.fn(),
      takeoverClaimAtomically: jest.fn(),
      saveResolutionWithBulkClose: saveResolutionWithBulkCloseMock,
      updateAiTriageAtomically: jest.fn(),
      countDistinctOpenReporters: jest.fn(),
      countFalseReportsByReporter: jest.fn(),
      countReportsByReporterSince: jest.fn(),
      countOpenReportsByTargetIds: jest.fn(),
      findQueuePage: jest.fn(),
      findOtherOpenReports: jest.fn(),
      findPastReportHistory: jest.fn(),
    };
    return { repo, claimAtomicallyMock, saveResolutionWithBulkCloseMock };
  };

  it('hydrates openReportCount badges in GetAdminReportsUseCase', async () => {
    const { repo } = createRepoMock();
    const report = Report.create({
      id: 'rpt-1',
      reportCode: 'MRG-RPT-4001',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 1,
      now: baseDate,
    });
    repo.findQueuePage.mockResolvedValue({
      items: [report],
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    repo.countOpenReportsByTargetIds.mockResolvedValue({ 'user-target': 3 });

    const useCase = new GetAdminReportsUseCase(repo);
    const result = await useCase.execute({});

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.openReportCount).toBe(3);
  });

  it('hydrates platform context, profiles, other open reports, and history in GetAdminReportDetailUseCase', async () => {
    const { repo } = createRepoMock();
    const report = Report.create({
      id: 'rpt-1',
      reportCode: 'MRG-RPT-4002',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.CHAT,
      sourceRefId: 'conv-1',
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 1,
      now: baseDate,
    });
    repo.findById.mockResolvedValue(report);
    repo.countOpenReportsByTargetIds.mockResolvedValue({ 'user-target': 2 });
    repo.findOtherOpenReports.mockResolvedValue([]);
    repo.findPastReportHistory.mockResolvedValue([]);

    const evidenceStorage: jest.Mocked<IReportEvidenceStoragePort> = {
      uploadEvidence: jest.fn(),
      getAdminDownloadUrl: jest.fn(),
      deleteEvidence: jest.fn(),
    };
    const getReportContextMock = jest.fn().mockResolvedValue(null);
    const chatFacade: jest.Mocked<IChatFacade> = {
      ensureActiveConversation: jest.fn(),
      hasChatInteraction: jest.fn(),
      hasCallInteraction: jest.fn(),
      getReportContext: getReportContextMock,
    };
    const publicProfileFacade: jest.Mocked<IPublicProfileFacade> = {
      isProfileInteractable: jest.fn(),
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn().mockResolvedValue(new Map()),
      blockUser: jest.fn(),
    };

    const useCase = new GetAdminReportDetailUseCase(repo, evidenceStorage, chatFacade, publicProfileFacade);
    const detail = await useCase.execute('rpt-1');

    expect(detail.openReportCount).toBe(2);
    expect(getReportContextMock).toHaveBeenCalledWith('conv-1', undefined);
  });

  it('throws CONFLICT when atomic claim loses race in ClaimReportUseCase', async () => {
    const { repo, claimAtomicallyMock } = createRepoMock();
    const report = Report.create({
      id: 'rpt-1',
      reportCode: 'MRG-RPT-4003',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    repo.findById.mockResolvedValue(report);
    claimAtomicallyMock.mockResolvedValue(null);

    const useCase = new ClaimReportUseCase(repo);
    try {
      await useCase.execute({ reportId: 'rpt-1', adminId: 'admin-1', isSuperAdmin: false });
      fail('Expected CONFLICT');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.CONFLICT);
    }
  });

  it('releases and takes over claims via dedicated ReleaseReportClaimUseCase and TakeoverReportClaimUseCase', async () => {
    const { repo } = createRepoMock();
    const claimed = Report.create({
      id: 'rpt-1',
      reportCode: 'MRG-RPT-4005',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    claimed.claim('admin-1', baseDate);
    repo.findById.mockResolvedValue(claimed);

    const released = Report.reconstitute({
      ...claimed.toJSON(),
      claimDetails: {
        status: ReportClaimStatus.UNCLAIMED,
        claimedByAdminId: null,
        claimedAt: null,
        claimExpiresAt: null,
      },
    });
    repo.releaseClaimAtomically.mockResolvedValue(released);

    const releaseUseCase = new ReleaseReportClaimUseCase(repo);
    const releaseResult = await releaseUseCase.execute({ reportId: 'rpt-1', adminId: 'admin-1', isSuperAdmin: false });
    expect(releaseResult.claimDetails.status).toBe(ReportClaimStatus.UNCLAIMED);

    const takenOver = Report.reconstitute({
      ...claimed.toJSON(),
      claimDetails: {
        status: ReportClaimStatus.CLAIMED,
        claimedByAdminId: 'super-1',
        claimedAt: baseDate,
        claimExpiresAt: null,
      },
    });
    repo.takeoverClaimAtomically.mockResolvedValue(takenOver);

    const takeoverUseCase = new TakeoverReportClaimUseCase(repo);
    const takeoverResult = await takeoverUseCase.execute({ reportId: 'rpt-1', adminId: 'super-1', isSuperAdmin: true });
    expect(takeoverResult.claimDetails.claimedByAdminId).toBe('super-1');
  });

  it('suspends user via IUserManagementFacade and bulk-closes related reports in ResolveReportUseCase', async () => {
    const { repo, saveResolutionWithBulkCloseMock } = createRepoMock();
    const report = Report.create({
      id: 'rpt-1',
      reportCode: 'MRG-RPT-4004',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 2,
      now: baseDate,
    });
    report.claim('admin-1', baseDate);
    repo.findById.mockResolvedValue(report);
    saveResolutionWithBulkCloseMock.mockResolvedValue({
      resolvedReportId: 'rpt-1',
      bulkClosedReportIds: ['rpt-2'],
    });

    const suspendUserMock = jest.fn().mockResolvedValue(undefined);
    const userManagementFacade: jest.Mocked<IUserManagementFacade> = {
      suspendUser: suspendUserMock,
      unsuspendUser: jest.fn(),
      banUser: jest.fn(),
      unbanUser: jest.fn(),
      getUsers: jest.fn(),
      getUserById: jest.fn(),
    };

    const publishMock = jest.fn().mockResolvedValue(undefined);
    const domainEventPublisher: IDomainEventPublisher = { publish: publishMock };

    const useCase = new ResolveReportUseCase(repo, userManagementFacade, domainEventPublisher);
    const dto = new ResolveReportDto();
    dto.decision = ReportResolutionDecision.SANCTION;
    dto.actionTaken = ReportSanctionAction.SUSPEND;
    dto.suspensionDuration = 7;
    dto.suspensionUnit = 'DAYS';
    dto.moderationNote = 'Repeated severe harassment';
    dto.relatedReportIdsToClose = ['rpt-2'];

    const res = await useCase.execute({ reportId: 'rpt-1', adminId: 'admin-1', dto });

    expect(suspendUserMock).toHaveBeenCalledWith('user-target', 7, 'DAYS', 'Repeated severe harassment');
    expect(publishMock).not.toHaveBeenCalled();
    expect(res.bulkClosedReportIds).toEqual(['rpt-2']);
    expect(res.report.status).toBe(ReportStatus.ACTIONED);
    expect(res.report.claimDetails.status).toBe(ReportClaimStatus.RESOLVED);
  });

  it('does not publish sanction failure event when report persistence or conflict fails', async () => {
    const { repo, saveResolutionWithBulkCloseMock } = createRepoMock();
    const report = Report.create({
      id: 'rpt-10',
      reportCode: 'MRG-RPT-4010',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    report.claim('admin-1', baseDate);
    repo.findById.mockResolvedValue(report);
    saveResolutionWithBulkCloseMock.mockRejectedValue(new DomainException(ErrorCode.CONFLICT, 'Version mismatch'));

    const suspendUserMock = jest.fn();
    const userManagementFacade = {
      suspendUser: suspendUserMock,
      banUser: jest.fn(),
    } as unknown as IUserManagementFacade;
    const publishMock = jest.fn();
    const useCase = new ResolveReportUseCase(repo, userManagementFacade, { publish: publishMock });

    const dto = new ResolveReportDto();
    dto.decision = ReportResolutionDecision.SANCTION;
    dto.actionTaken = ReportSanctionAction.SUSPEND;
    dto.moderationNote = 'Harassment';

    await expect(useCase.execute({ reportId: 'rpt-10', adminId: 'admin-1', dto })).rejects.toThrow('Version mismatch');
    expect(suspendUserMock).not.toHaveBeenCalled();
    expect(publishMock).not.toHaveBeenCalled();
  });

  it.each([
    { actionTaken: ReportSanctionAction.SUSPEND, errorMessage: 'User already suspended' },
    { actionTaken: ReportSanctionAction.BAN, errorMessage: 'User ban failed' },
  ])(
    'publishes REPORT_SANCTION_ENFORCEMENT_FAILED and rethrows original error on post-commit $actionTaken failure',
    async ({ actionTaken, errorMessage }) => {
      const { repo, saveResolutionWithBulkCloseMock } = createRepoMock();
      const report = Report.create({
        id: 'rpt-11',
        reportCode: 'MRG-RPT-4011',
        reporterId: 'user-1',
        reportedUserId: 'user-target-secret',
        source: ReportSource.PROFILE,
        reason: ReportReason.HARASSMENT_OR_HATE,
        reporterTrustTier: ReporterTrustTier.NORMAL,
        distinctOpenReporterCount: 1,
        now: baseDate,
      });
      report.claim('admin-1', baseDate);
      repo.findById.mockResolvedValue(report);
      saveResolutionWithBulkCloseMock.mockResolvedValue({
        resolvedReportId: 'rpt-11',
        bulkClosedReportIds: ['rpt-12'],
      });

      const userError = new DomainException(ErrorCode.CONFLICT, errorMessage);
      const userManagementFacade = {
        suspendUser: jest.fn().mockRejectedValue(userError),
        banUser: jest.fn().mockRejectedValue(userError),
      } as unknown as IUserManagementFacade;
      const publishMock = jest.fn().mockResolvedValue(undefined);
      const useCase = new ResolveReportUseCase(repo, userManagementFacade, { publish: publishMock });

      const dto = new ResolveReportDto();
      dto.decision = ReportResolutionDecision.SANCTION;
      dto.actionTaken = actionTaken;
      dto.moderationNote = 'Private user content note';

      await expect(useCase.execute({ reportId: 'rpt-11', adminId: 'admin-1', dto })).rejects.toThrow(userError);

      expect(publishMock).toHaveBeenCalledTimes(1);
      const [publishedEvent] = publishMock.mock.calls[0] as [ReportSanctionEnforcementFailedEvent];
      expect(publishedEvent).toMatchObject({
        eventName: REPORT_SANCTION_ENFORCEMENT_FAILED,
        reportId: 'rpt-11',
        adminId: 'admin-1',
        sanction: actionTaken,
        enforcementOutcome: REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
        bulkClosedReportIds: ['rpt-12'],
      });
      expect(JSON.stringify(publishedEvent)).not.toContain('Private user content note');
      expect(JSON.stringify(publishedEvent)).not.toContain('user-target-secret');
      expect(JSON.stringify(publishedEvent)).not.toContain(errorMessage);
    },
  );

  it('keeps initial business error visible when event publisher or listener fails', async () => {
    const { repo, saveResolutionWithBulkCloseMock } = createRepoMock();
    const report = Report.create({
      id: 'rpt-13',
      reportCode: 'MRG-RPT-4013',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    report.claim('admin-1', baseDate);
    repo.findById.mockResolvedValue(report);
    saveResolutionWithBulkCloseMock.mockResolvedValue({
      resolvedReportId: 'rpt-13',
      bulkClosedReportIds: [],
    });

    const originalError = new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, 'User facade unavailable');
    const userManagementFacade = {
      banUser: jest.fn().mockRejectedValue(originalError),
    } as unknown as IUserManagementFacade;
    const publishMock = jest.fn().mockRejectedValue(new Error('Listener failed'));
    const useCase = new ResolveReportUseCase(repo, userManagementFacade, { publish: publishMock });

    const dto = new ResolveReportDto();
    dto.decision = ReportResolutionDecision.SANCTION;
    dto.actionTaken = ReportSanctionAction.BAN;
    dto.moderationNote = 'Ban note';

    await expect(useCase.execute({ reportId: 'rpt-13', adminId: 'admin-1', dto })).rejects.toThrow(originalError);
  });
});
