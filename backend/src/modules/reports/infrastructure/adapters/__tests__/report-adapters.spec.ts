import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { IPrivateS3StorageService } from '../../../../../shared/domain/interfaces/private-s3-storage.interface';
import {
  ReportAiSignal,
  ReportEvidenceScanStatus,
  ReportReason,
  ReportSeverityRank,
  ReportSource,
} from '../../../domain/enums/report.enums';
import { REPORT_EVIDENCE_PRESIGN_CONFIG } from '../../constants/report-adapters.constant';
import { GeminiReportTriageAdapter } from '../gemini-report-triage.adapter';
import { S3ReportEvidenceStorageAdapter } from '../s3-report-evidence-storage.adapter';

describe('Report Infrastructure Adapters', () => {
  describe('GeminiReportTriageAdapter', () => {
    it('returns deterministic fallback when description is empty or Gemini key is absent', async () => {
      const adapter = new GeminiReportTriageAdapter();
      const result = await adapter.triageReportText({
        reportCode: 'MRG-RPT-3001',
        source: ReportSource.PROFILE,
        reason: ReportReason.HARASSMENT_OR_HATE,
        sanitizedDescription: '   ',
        baselineSeverityRank: ReportSeverityRank.HIGH,
      });

      expect(result).toEqual({
        aiSignal: ReportAiSignal.NOT_EVALUATED,
        recommendedSeverityRank: ReportSeverityRank.HIGH,
        usedFallback: true,
      });
    });
  });

  describe('S3ReportEvidenceStorageAdapter', () => {
    it('uploads private evidence under report-evidence/<reportId> and generates attachment presigned URLs', async () => {
      const uploadPrivateFile = jest.fn().mockResolvedValue({
        key: 'report-evidence/rpt-1/file.png',
        mimeType: 'image/png',
        sizeBytes: 256,
      });
      const getPresignedUrl = jest.fn().mockResolvedValue('https://s3.example.com/signed');
      const deletePrivateFile = jest.fn().mockResolvedValue(undefined);

      const s3Service: IPrivateS3StorageService = {
        uploadPrivateFile,
        getPrivateFileBuffer: jest.fn(),
        getPresignedUrl,
        deletePrivateFile,
      };

      const adapter = new S3ReportEvidenceStorageAdapter(s3Service);
      const uploaded = await adapter.uploadEvidence({
        reportId: 'rpt-1',
        buffer: Buffer.from('png-bytes'),
      });

      expect(uploaded.s3Key).toBe('report-evidence/rpt-1/file.png');
      const [uploadCall] = uploadPrivateFile.mock.calls[0] as [{ folder: string }];
      expect(uploadCall.folder).toBe('report-evidence/rpt-1');

      const signedUrl = await adapter.getAdminDownloadUrl(uploaded);
      expect(signedUrl).toBe('https://s3.example.com/signed');
      expect(getPresignedUrl).toHaveBeenCalledWith(
        'report-evidence/rpt-1/file.png',
        REPORT_EVIDENCE_PRESIGN_CONFIG.EXPIRY_SECONDS,
        {
          responseContentDisposition: REPORT_EVIDENCE_PRESIGN_CONFIG.CONTENT_DISPOSITION,
        },
      );

      await expect(
        adapter.getAdminDownloadUrl({
          ...uploaded,
          scanStatus: ReportEvidenceScanStatus.QUARANTINED,
        }),
      ).rejects.toThrow(DomainException);
    });
  });
});
