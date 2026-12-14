import { validate } from 'class-validator';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { IChatFacade } from '../../../../chat/application/interfaces/chat-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { Report } from '../../../domain/entities/report.entity';
import {
  ReportAiSignal,
  ReporterTrustTier,
  ReportEvidenceScanStatus,
  ReportReason,
  ReportSeverityRank,
  ReportSource,
} from '../../../domain/enums/report.enums';
import { IReportRepository } from '../../../domain/interfaces/report-repository.interface';
import { CreateReportDto } from '../../dtos/create-report.dto';
import { IReportAiTriagePort } from '../../interfaces/report-ai-triage.port';
import { IReportEvidenceStoragePort } from '../../interfaces/report-evidence-storage.port';
import { CreateReportUseCase } from '../create-report.use-case';

describe('CreateReportDto & CreateReportUseCase', () => {
  const baseDate = new Date('2026-12-14T10:00:00.000Z');

  const createMocks = () => {
    const updateAiTriageMock = jest.fn();
    const reportRepository: jest.Mocked<IReportRepository> = {
      create: jest.fn(),
      findById: jest.fn(),
      findPendingByReporterAndTarget: jest.fn(),
      appendEvidenceAtomically: jest.fn(),
      claimAtomically: jest.fn(),
      releaseClaimAtomically: jest.fn(),
      takeoverClaimAtomically: jest.fn(),
      saveResolutionWithBulkClose: jest.fn(),
      updateAiTriageAtomically: updateAiTriageMock,
      countDistinctOpenReporters: jest.fn(),
      countFalseReportsByReporter: jest.fn(),
      countReportsByReporterSince: jest.fn(),
      countOpenReportsByTargetIds: jest.fn(),
      findQueuePage: jest.fn(),
      findOtherOpenReports: jest.fn(),
      findPastReportHistory: jest.fn(),
      findUrgentUnclaimedReports: jest.fn(),
      markUrgentAlertSent: jest.fn(),
    };

    const evidenceStorage: jest.Mocked<IReportEvidenceStoragePort> = {
      uploadEvidence: jest.fn(),
      getAdminDownloadUrl: jest.fn(),
      deleteEvidence: jest.fn(),
    };

    const aiTriage: jest.Mocked<IReportAiTriagePort> = {
      triageReportText: jest.fn(),
    };

    const chatFacade: jest.Mocked<IChatFacade> = {
      ensureActiveConversation: jest.fn(),
      hasChatInteraction: jest.fn(),
      hasCallInteraction: jest.fn(),
      getReportContext: jest.fn(),
    };

    const blockUserMock = jest.fn();
    const publicProfileFacade: jest.Mocked<IPublicProfileFacade> = {
      isProfileInteractable: jest.fn(),
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn(),
      blockUser: blockUserMock,
    };

    return {
      reportRepository,
      evidenceStorage,
      aiTriage,
      chatFacade,
      publicProfileFacade,
      blockUserMock,
      updateAiTriageMock,
    };
  };

  it('validates hybrid description requirement on CreateReportDto', async () => {
    const audioDto = new CreateReportDto();
    audioDto.reportedUserId = 'user-2';
    audioDto.source = ReportSource.AUDIO_CALL;
    audioDto.sourceRefId = 'call-1';
    audioDto.reason = ReportReason.HARASSMENT_OR_HATE;

    const audioErrors = await validate(audioDto);
    expect(audioErrors.some((err) => err.property === 'description')).toBe(true);

    const profileDto = new CreateReportDto();
    profileDto.reportedUserId = 'user-2';
    profileDto.source = ReportSource.PROFILE;
    profileDto.reason = ReportReason.FAKE_PROFILE_OR_IMPERSONATION;

    const profileErrors = await validate(profileDto);
    expect(profileErrors).toHaveLength(0);
  });

  it('rejects chat report when IChatFacade.hasChatInteraction returns false', async () => {
    const { reportRepository, evidenceStorage, aiTriage, chatFacade, publicProfileFacade } = createMocks();
    publicProfileFacade.isProfileInteractable.mockResolvedValue(true);
    chatFacade.hasChatInteraction.mockResolvedValue(false);

    const useCase = new CreateReportUseCase(
      reportRepository,
      evidenceStorage,
      aiTriage,
      chatFacade,
      publicProfileFacade,
    );

    const dto = new CreateReportDto();
    dto.reportedUserId = 'user-2';
    dto.source = ReportSource.CHAT;
    dto.sourceRefId = 'conv-1';
    dto.reason = ReportReason.HARASSMENT_OR_HATE;

    await expect(useCase.execute({ reporterId: 'user-1', dto })).rejects.toThrow(DomainException);
  });

  it('enforces daily rate limit for low-trust reporters', async () => {
    const { reportRepository, evidenceStorage, aiTriage, chatFacade, publicProfileFacade } = createMocks();
    publicProfileFacade.isProfileInteractable.mockResolvedValue(true);
    reportRepository.countFalseReportsByReporter.mockResolvedValue(2);
    reportRepository.countReportsByReporterSince.mockResolvedValue(3);

    const useCase = new CreateReportUseCase(
      reportRepository,
      evidenceStorage,
      aiTriage,
      chatFacade,
      publicProfileFacade,
    );

    const dto = new CreateReportDto();
    dto.reportedUserId = 'user-2';
    dto.source = ReportSource.PROFILE;
    dto.reason = ReportReason.SPAM_OR_SOLICITATION;

    try {
      await useCase.execute({ reporterId: 'user-1', dto });
      fail('Expected RATE_LIMIT_EXCEEDED');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.RATE_LIMIT_EXCEEDED);
    }
  });

  it('appends evidence to existing UNCLAIMED report and optionally blocks user', async () => {
    const { reportRepository, evidenceStorage, aiTriage, chatFacade, publicProfileFacade, blockUserMock } =
      createMocks();
    publicProfileFacade.isProfileInteractable.mockResolvedValue(true);
    reportRepository.countFalseReportsByReporter.mockResolvedValue(0);
    reportRepository.countReportsByReporterSince.mockResolvedValue(0);
    reportRepository.countDistinctOpenReporters.mockResolvedValue(1);

    const existing = Report.create({
      id: 'rpt-1',
      reportCode: 'MRG-RPT-1',
      reporterId: 'user-1',
      reportedUserId: 'user-2',
      source: ReportSource.PROFILE,
      reason: ReportReason.SPAM_OR_SOLICITATION,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    reportRepository.findPendingByReporterAndTarget.mockResolvedValue(existing);
    evidenceStorage.uploadEvidence.mockResolvedValue({
      s3Key: 'report-evidence/rpt-1/img.png',
      mimeType: 'image/png',
      sizeBytes: 128,
      scanStatus: ReportEvidenceScanStatus.CLEAN,
      submittedAt: baseDate,
    });
    reportRepository.appendEvidenceAtomically.mockResolvedValue(existing);

    const useCase = new CreateReportUseCase(
      reportRepository,
      evidenceStorage,
      aiTriage,
      chatFacade,
      publicProfileFacade,
    );

    const dto = new CreateReportDto();
    dto.reportedUserId = 'user-2';
    dto.source = ReportSource.PROFILE;
    dto.reason = ReportReason.HARASSMENT_OR_HATE;
    dto.blockUser = true;

    const response = await useCase.execute({
      reporterId: 'user-1',
      dto,
      evidenceBuffers: [Buffer.from('img')],
    });

    expect(response.appendedToExisting).toBe(true);
    expect(response.blockedUser).toBe(true);
    expect(blockUserMock).toHaveBeenCalledWith('user-1', 'user-2', ReportReason.HARASSMENT_OR_HATE);
  });

  it('creates new report when existing report is CLAIMED and applies selective AI triage', async () => {
    const { reportRepository, evidenceStorage, aiTriage, chatFacade, publicProfileFacade, updateAiTriageMock } =
      createMocks();
    publicProfileFacade.isProfileInteractable.mockResolvedValue(true);
    reportRepository.countFalseReportsByReporter.mockResolvedValue(0);
    reportRepository.countReportsByReporterSince.mockResolvedValue(0);
    reportRepository.countDistinctOpenReporters.mockResolvedValue(0);

    const claimedExisting = Report.create({
      id: 'rpt-old',
      reportCode: 'MRG-RPT-OLD',
      reporterId: 'user-1',
      reportedUserId: 'user-2',
      source: ReportSource.PROFILE,
      reason: ReportReason.SPAM_OR_SOLICITATION,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    claimedExisting.claim('admin-1', baseDate);
    reportRepository.findPendingByReporterAndTarget.mockResolvedValue(claimedExisting);

    const created = Report.create({
      id: 'rpt-new',
      reportCode: 'MRG-RPT-NEW',
      reporterId: 'user-1',
      reportedUserId: 'user-2',
      source: ReportSource.PROFILE,
      reason: ReportReason.OTHER,
      description: 'Threatening to leak private photos',
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });
    reportRepository.create.mockResolvedValue(created);
    aiTriage.triageReportText.mockResolvedValue({
      aiSignal: ReportAiSignal.UPGRADED_HIDDEN_RISK,
      recommendedSeverityRank: ReportSeverityRank.CRITICAL,
      usedFallback: false,
    });
    reportRepository.updateAiTriageAtomically.mockResolvedValue(created);

    const useCase = new CreateReportUseCase(
      reportRepository,
      evidenceStorage,
      aiTriage,
      chatFacade,
      publicProfileFacade,
    );

    const dto = new CreateReportDto();
    dto.reportedUserId = 'user-2';
    dto.source = ReportSource.PROFILE;
    dto.reason = ReportReason.OTHER;
    dto.description = 'Threatening to leak private photos';

    const response = await useCase.execute({ reporterId: 'user-1', dto });
    expect(response.appendedToExisting).toBe(false);
    expect(response.report.severityRank).toBe(ReportSeverityRank.CRITICAL);
    expect(updateAiTriageMock).toHaveBeenCalledTimes(1);
  });
});
