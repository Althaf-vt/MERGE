import { Inject, Injectable } from '@nestjs/common';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { validateFileMagicBytes } from '../../../../shared/domain/utils/magic-byte-validator.util';
import {
  AttachmentScanVerdict,
  ISupportAttachmentScannerPort,
  ScanSupportAttachmentInput,
} from '../../application/interfaces/support-attachment-scanner.interface';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { AttachmentScanStatus } from '../../domain/enums/support.enums';

@Injectable()
export class MagicBytesSupportAttachmentScannerAdapter implements ISupportAttachmentScannerPort {
  constructor(
    @Inject(PRIVATE_S3_STORAGE_SERVICE)
    private readonly _privateS3Storage: IPrivateS3StorageService,
  ) {}

  async scan(input: ScanSupportAttachmentInput): Promise<AttachmentScanVerdict> {
    const buffer = await this._privateS3Storage.getPrivateFileBuffer(input.s3Key);
    const validation = validateFileMagicBytes(buffer, SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES);

    if (!validation.valid || validation.detectedMimeType !== input.mimeType) {
      return AttachmentScanStatus.QUARANTINED;
    }

    return AttachmentScanStatus.CLEAN;
  }
}
