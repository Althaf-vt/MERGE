import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import {
  ReportAiSignal,
  ReportClaimStatus,
  ReporterTrustTier,
  ReportEvidenceScanStatus,
  ReportReason,
  ReportSanctionAction,
  ReportSeverityRank,
  ReportSource,
  ReportStatus,
} from '../../enums/report.enums';
import { ReportEvidenceEntry } from '../../interfaces/report.types';
import { ClaimDetailsVO } from '../../value-objects/claim-details.vo';
import { Report } from '../report.entity';

describe('Report Domain (ClaimDetailsVO & Report Aggregate)', () => {
  const baseDate = new Date('2026-12-14T10:00:00.000Z');

  const createSampleEvidence = (suffix: string): ReportEvidenceEntry => ({
    s3Key: `report-evidence/rpt-1/${suffix}.png`,
    mimeType: 'image/png',
    sizeBytes: 1024,
    scanStatus: ReportEvidenceScanStatus.CLEAN,
    submittedAt: baseDate,
  });

  describe('ClaimDetailsVO', () => {
    it('supports unclaimed -> claim -> release -> takeover -> resolve lifecycle', () => {
      const unclaimed = ClaimDetailsVO.unclaimed();
      expect(unclaimed.status).toBe(ReportClaimStatus.UNCLAIMED);

      const claimed = unclaimed.claim('admin-1', baseDate);
      expect(claimed.status).toBe(ReportClaimStatus.CLAIMED);
      expect(claimed.claimedByAdminId).toBe('admin-1');

      expect(() => claimed.claim('admin-2', baseDate)).toThrow(DomainException);

      const released = claimed.release('admin-1', false);
      expect(released.status).toBe(ReportClaimStatus.UNCLAIMED);

      const claimedAgain = released.claim('admin-1', baseDate);
      expect(() => claimedAgain.release('admin-2', false)).toThrow(DomainException);

      expect(() => claimedAgain.takeover('admin-2', false, baseDate)).toThrow(DomainException);
      const takenOver = claimedAgain.takeover('super-1', true, baseDate);
      expect(takenOver.claimedByAdminId).toBe('super-1');

      expect(() => takenOver.validateCanResolve('admin-1')).toThrow(DomainException);
      expect(() => takenOver.validateCanResolve('super-1')).not.toThrow();

      const resolved = takenOver.resolve();
      expect(resolved.status).toBe(ReportClaimStatus.RESOLVED);
      expect(() => resolved.claim('admin-3', baseDate)).toThrow(DomainException);
    });
  });

  describe('Report Aggregate', () => {
    it('rejects self-reports and enforces hybrid description rules', () => {
      expect(() =>
        Report.create({
          reportCode: 'MRG-RPT-1001',
          reporterId: 'user-1',
          reportedUserId: 'user-1',
          source: ReportSource.PROFILE,
          reason: ReportReason.HARASSMENT_OR_HATE,
          reporterTrustTier: ReporterTrustTier.NORMAL,
          distinctOpenReporterCount: 0,
          now: baseDate,
        }),
      ).toThrow(DomainException);

      expect(() =>
        Report.create({
          reportCode: 'MRG-RPT-1002',
          reporterId: 'user-1',
          reportedUserId: 'user-2',
          source: ReportSource.AUDIO_CALL,
          sourceRefId: 'call-1',
          reason: ReportReason.HARASSMENT_OR_HATE,
          description: 'hey',
          reporterTrustTier: ReporterTrustTier.NORMAL,
          distinctOpenReporterCount: 0,
          now: baseDate,
        }),
      ).toThrow(DomainException);

      expect(() =>
        Report.create({
          reportCode: 'MRG-RPT-1003',
          reporterId: 'user-1',
          reportedUserId: 'user-2',
          source: ReportSource.PROFILE,
          reason: ReportReason.OTHER,
          reporterTrustTier: ReporterTrustTier.NORMAL,
          distinctOpenReporterCount: 0,
          now: baseDate,
        }),
      ).toThrow(DomainException);
    });

    it('computes deterministic severity floor, upgrades on safety keywords, and bumps for repeat offenders', () => {
      const keywordReport = Report.create({
        reportCode: 'MRG-RPT-1004',
        reporterId: 'user-1',
        reportedUserId: 'user-2',
        source: ReportSource.PROFILE,
        reason: ReportReason.OTHER,
        description: 'Attempting to blackmail me with photos',
        reporterTrustTier: ReporterTrustTier.NORMAL,
        distinctOpenReporterCount: 0,
        now: baseDate,
      });
      expect(keywordReport.severityRank).toBe(ReportSeverityRank.CRITICAL);

      const repeatOffenderReport = Report.create({
        reportCode: 'MRG-RPT-1005',
        reporterId: 'user-3',
        reportedUserId: 'user-2',
        source: ReportSource.PROFILE,
        reason: ReportReason.FAKE_PROFILE_OR_IMPERSONATION,
        reporterTrustTier: ReporterTrustTier.NORMAL,
        distinctOpenReporterCount: 3,
        now: baseDate,
      });
      expect(repeatOffenderReport.severityRank).toBe(ReportSeverityRank.HIGH);
    });

    it('allows UNCLAIMED evidence append and blocks append once CLAIMED', () => {
      const report = Report.create({
        reportCode: 'MRG-RPT-1006',
        reporterId: 'user-1',
        reportedUserId: 'user-2',
        source: ReportSource.CHAT,
        sourceRefId: 'conv-1',
        reason: ReportReason.SPAM_OR_SOLICITATION,
        reporterTrustTier: ReporterTrustTier.NORMAL,
        distinctOpenReporterCount: 0,
        now: baseDate,
      });

      report.appendEvidence([createSampleEvidence('1')], ReportReason.HARASSMENT_OR_HATE, 0, baseDate);
      expect(report.evidenceEntries).toHaveLength(1);
      expect(report.severityRank).toBe(ReportSeverityRank.HIGH);

      report.claim('admin-1', baseDate);
      try {
        report.appendEvidence([createSampleEvidence('2')], ReportReason.THREATS_OR_BLACKMAIL, 0, baseDate);
        fail('Expected DomainException on append to claimed report');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(DomainException);
        expect((error as DomainException).code).toBe(ErrorCode.CONFLICT);
      }
    });

    it('never downgrades severityRank on AI triage and requires claim ownership before resolution', () => {
      const report = Report.create({
        reportCode: 'MRG-RPT-1007',
        reporterId: 'user-1',
        reportedUserId: 'user-2',
        source: ReportSource.CHAT,
        sourceRefId: 'conv-2',
        reason: ReportReason.THREATS_OR_BLACKMAIL,
        description: 'Threatening messages',
        reporterTrustTier: ReporterTrustTier.NORMAL,
        distinctOpenReporterCount: 0,
        now: baseDate,
      });

      report.applyAiTriage(ReportAiSignal.MISMATCH_OR_LOW_SIGNAL, ReportSeverityRank.LOW, 0, baseDate);
      expect(report.severityRank).toBe(ReportSeverityRank.CRITICAL);
      expect(report.aiSignal).toBe(ReportAiSignal.MISMATCH_OR_LOW_SIGNAL);

      expect(() =>
        report.resolveWithSanction('admin-1', ReportSanctionAction.WARN, 'Issued formal warning', baseDate),
      ).toThrow(DomainException);

      report.claim('admin-1', baseDate);
      report.resolveWithSanction('admin-1', ReportSanctionAction.WARN, 'Issued formal warning', baseDate);
      expect(report.status).toBe(ReportStatus.ACTIONED);
      expect(report.resolution?.actionTaken).toBe(ReportSanctionAction.WARN);
      expect(report.claimDetails.status).toBe(ReportClaimStatus.RESOLVED);
    });
  });
});
