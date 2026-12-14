import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  IReportEvidenceStoragePort,
  ReportEvidenceUploadInput,
} from '../../application/interfaces/report-evidence-storage.port';
import { REPORT_ERROR_MESSAGES } from '../../domain/constants/report-error-messages.constant';
import { REPORT_POLICY } from '../../domain/constants/report.constants';
import { ReportEvidenceScanStatus } from '../../domain/enums/report.enums';
import { ReportEvidenceEntry } from '../../domain/interfaces/report.types';
import { REPORT_EVIDENCE_PRESIGN_CONFIG } from '../constants/report-adapters.constant';

@Injectable()
export class S3ReportEvidenceStorageAdapter implements IReportEvidenceStoragePort {
  constructor(
    @Inject(PRIVATE_S3_STORAGE_SERVICE)
    private readonly privateS3Storage: IPrivateS3StorageService,
  ) {}

  public async uploadEvidence(input: ReportEvidenceUploadInput): Promise<ReportEvidenceEntry> {
    const trimmedReportId = input.reportId.trim();
    if (!trimmedReportId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORT_NOT_FOUND);
    }

    const uploaded = await this.privateS3Storage.uploadPrivateFile({
      folder: `${REPORT_POLICY.EVIDENCE_STORAGE_PREFIX}/${trimmedReportId}`,
      buffer: input.buffer,
      allowedMimeTypes: REPORT_POLICY.ALLOWED_EVIDENCE_MIME_TYPES,
      maxSizeBytes: REPORT_POLICY.MAX_EVIDENCE_SIZE_BYTES,
    });

    return {
      s3Key: uploaded.key,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
      scanStatus: EnvConfig.app.isProduction ? ReportEvidenceScanStatus.PENDING : ReportEvidenceScanStatus.CLEAN,
      submittedAt: new Date(),
    };
  }

  public async getAdminDownloadUrl(entry: ReportEvidenceEntry): Promise<string> {
    if (!entry.s3Key.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.EVIDENCE_KEY_REQUIRED);
    }

    if (entry.scanStatus === ReportEvidenceScanStatus.QUARANTINED) {
      throw new DomainException(ErrorCode.FORBIDDEN, REPORT_ERROR_MESSAGES.EVIDENCE_QUARANTINED);
    }

    if (EnvConfig.app.isProduction && entry.scanStatus === ReportEvidenceScanStatus.PENDING) {
      throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.EVIDENCE_SCAN_PENDING);
    }

    return this.privateS3Storage.getPresignedUrl(entry.s3Key, REPORT_EVIDENCE_PRESIGN_CONFIG.EXPIRY_SECONDS, {
      responseContentDisposition: REPORT_EVIDENCE_PRESIGN_CONFIG.CONTENT_DISPOSITION,
    });
  }

  public async deleteEvidence(s3Key: string): Promise<void> {
    if (!s3Key.trim()) {
      return;
    }
    await this.privateS3Storage.deletePrivateFile(s3Key);
  }
}
