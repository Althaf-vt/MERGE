import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_ATTACHMENT_STORAGE, SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { AttachmentScanStatus } from '../../domain/enums/support.enums';
import {
  ISupportAttachmentStorageService,
  SupportAttachmentUploadResult,
} from '../../application/interfaces/support-attachment-storage.interface';

@Injectable()
export class SupportAttachmentStorageService implements ISupportAttachmentStorageService {
  constructor(
    @Inject(PRIVATE_S3_STORAGE_SERVICE)
    private readonly _privateS3Storage: IPrivateS3StorageService,
  ) {}

  async upload(ticketId: string, buffer: Buffer): Promise<SupportAttachmentUploadResult> {
    const normalizedTicketId = ticketId.trim();
    if (!normalizedTicketId) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SUPPORT_ERROR_MESSAGES.SUPPORT_ATTACHMENT_STORAGE_INVALID_TICKET,
      );
    }

    const uploaded = await this._privateS3Storage.uploadPrivateFile({
      folder: `${SUPPORT_ATTACHMENT_STORAGE.FOLDER_PREFIX}/${normalizedTicketId}`,
      buffer,
      allowedMimeTypes: SUPPORT_ATTACHMENT_STORAGE.ALLOWED_MIME_TYPES,
      maxSizeBytes: SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES,
    });

    return {
      key: uploaded.key,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
    };
  }

  async presign(key: string, scanStatus: AttachmentScanStatus): Promise<string> {
    if (!key.trim()) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);
    }
    if (scanStatus === AttachmentScanStatus.QUARANTINED) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.ATTACHMENT_QUARANTINED);
    }
    if (scanStatus !== AttachmentScanStatus.CLEAN) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ATTACHMENT_SCAN_PENDING);
    }

    return this._privateS3Storage.getPresignedUrl(key, SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS, {
      responseContentDisposition: `${SUPPORT_ATTACHMENT_STORAGE.CONTENT_DISPOSITION}`,
    });
  }

  async delete(key: string): Promise<void> {
    if (!key.trim()) return;
    await this._privateS3Storage.deletePrivateFile(key);
  }
}
