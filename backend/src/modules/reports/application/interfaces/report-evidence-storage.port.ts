import { ReportEvidenceEntry } from '../../domain/interfaces/report.types';

export const REPORT_EVIDENCE_STORAGE_PORT = Symbol('REPORT_EVIDENCE_STORAGE_PORT');

export interface ReportEvidenceUploadInput {
  readonly reportId: string;
  readonly buffer: Buffer;
}

export interface IReportEvidenceStoragePort {
  uploadEvidence(input: ReportEvidenceUploadInput): Promise<ReportEvidenceEntry>;
  getAdminDownloadUrl(entry: ReportEvidenceEntry): Promise<string>;
  deleteEvidence(s3Key: string): Promise<void>;
}
