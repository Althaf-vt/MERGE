import { AttachmentScanStatus } from '../../domain/enums/support.enums';

export const SUPPORT_ATTACHMENT_STORAGE_SERVICE = 'SUPPORT_ATTACHMENT_STORAGE_SERVICE';

export interface SupportAttachmentUploadResult {
  readonly key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface ISupportAttachmentStorageService {
  upload(ticketId: string, buffer: Buffer): Promise<SupportAttachmentUploadResult>;
  presign(key: string, scanStatus: AttachmentScanStatus): Promise<string>;
  delete(key: string): Promise<void>;
}
