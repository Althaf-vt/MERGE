import { AttachmentScanStatus } from '../../domain/enums/support.enums';

export const SUPPORT_ATTACHMENT_SCANNER_PORT = 'SUPPORT_ATTACHMENT_SCANNER_PORT';
export const MAGIC_BYTES_SUPPORT_ATTACHMENT_SCANNER = 'MAGIC_BYTES_SUPPORT_ATTACHMENT_SCANNER';
export const CLAMAV_SUPPORT_ATTACHMENT_SCANNER = 'CLAMAV_SUPPORT_ATTACHMENT_SCANNER';

export interface ScanSupportAttachmentInput {
  readonly s3Key: string;
  readonly mimeType: string;
  readonly ticketId: string;
}

export type AttachmentScanVerdict = AttachmentScanStatus.CLEAN | AttachmentScanStatus.QUARANTINED;

export interface ISupportAttachmentScannerPort {
  scan(input: ScanSupportAttachmentInput): Promise<AttachmentScanVerdict>;
}
