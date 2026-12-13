import { Injectable } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  DEFAULT_MAX_ATTACHMENT_BYTES,
  MIME_TO_EXTENSION,
} from '../../domain/constants/file-validation.constant';
import { SHARED_ERROR_MESSAGES } from '../../domain/constants/shared-error-messages.constant';
import { ErrorCode } from '../../domain/enums/error-code.enum';
import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  IPrivateS3StorageService,
  PresignedUrlOptions,
  PrivateFileUploadInput,
  PrivateFileUploadResult,
} from '../../domain/interfaces/private-s3-storage.interface';
import { getErrorMessage } from '../../domain/utils/error.util';
import { validateFileMagicBytes } from '../../domain/utils/magic-byte-validator.util';
import { EnvConfig } from '../config/env.config';
import { PRIVATE_S3_CONFIG } from '../constants/private-s3.constant';

@Injectable()
export class PrivateS3StorageService implements IPrivateS3StorageService {
  private _client: S3Client | null = null;

  private _getConfiguredClient(): { client: S3Client; bucketName: string } {
    const { region, accessKeyId, secretAccessKey, bucketName } = EnvConfig.aws;

    if (!region || !accessKeyId || !secretAccessKey || !bucketName) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, SHARED_ERROR_MESSAGES.PRIVATE_S3_STORAGE_UNAVAILABLE);
    }

    if (!this._client) {
      this._client = new S3Client({
        region,
        credentials: { accessKeyId, secretAccessKey },
        maxAttempts: PRIVATE_S3_CONFIG.S3_MAX_ATTEMPTS,
      });
    }

    return { client: this._client, bucketName };
  }

  async uploadPrivateFile(input: PrivateFileUploadInput): Promise<PrivateFileUploadResult> {
    if (!Buffer.isBuffer(input.buffer) || input.buffer.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SHARED_ERROR_MESSAGES.PRIVATE_S3_EMPTY_FILE);
    }

    const maxBytes = input.maxSizeBytes ?? DEFAULT_MAX_ATTACHMENT_BYTES;
    if (input.buffer.length > maxBytes) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SHARED_ERROR_MESSAGES.PRIVATE_S3_FILE_TOO_LARGE);
    }

    const allowedMimeTypes = input.allowedMimeTypes ?? ALLOWED_ATTACHMENT_MIME_TYPES;
    const validation = validateFileMagicBytes(input.buffer, allowedMimeTypes);
    if (!validation.valid || !validation.detectedMimeType) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SHARED_ERROR_MESSAGES.PRIVATE_S3_INVALID_MAGIC_BYTES);
    }

    const { client, bucketName } = this._getConfiguredClient();
    const extension = MIME_TO_EXTENSION[validation.detectedMimeType] ?? PRIVATE_S3_CONFIG.FALLBACK_EXTENSION;
    const cleanFolder = input.folder.replace(/^\/+|\/+$/g, '');
    const key = cleanFolder ? `${cleanFolder}/${uuidv4()}.${extension}` : `${uuidv4()}.${extension}`;

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucketName,
          Key: key,
          Body: input.buffer,
          ContentType: validation.detectedMimeType,
        }),
      );
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${SHARED_ERROR_MESSAGES.PRIVATE_S3_UPLOAD_FAILED} (${getErrorMessage(error)})`,
      );
    }

    return {
      key,
      mimeType: validation.detectedMimeType,
      sizeBytes: input.buffer.length,
    };
  }

  async getPrivateFileBuffer(key: string): Promise<Buffer> {
    if (!key) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SHARED_ERROR_MESSAGES.PRIVATE_S3_READ_FAILED);
    }

    const { client, bucketName } = this._getConfiguredClient();

    try {
      const response = await client.send(
        new GetObjectCommand({
          Bucket: bucketName,
          Key: key,
        }),
      );
      if (!response.Body) {
        throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, SHARED_ERROR_MESSAGES.PRIVATE_S3_EMPTY_RESPONSE_BODY);
      }
      const bytes = await response.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch (error: unknown) {
      if (error instanceof DomainException) {
        throw error;
      }
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${SHARED_ERROR_MESSAGES.PRIVATE_S3_READ_FAILED} (${getErrorMessage(error)})`,
      );
    }
  }

  async getPresignedUrl(
    key: string,
    expiresInSeconds = PRIVATE_S3_CONFIG.DEFAULT_PRESIGNED_EXPIRY_SECONDS,
    options?: PresignedUrlOptions,
  ): Promise<string> {
    if (!key) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SHARED_ERROR_MESSAGES.PRIVATE_S3_PRESIGN_FAILED);
    }

    const { client, bucketName } = this._getConfiguredClient();

    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
        ...(options?.responseContentDisposition
          ? { ResponseContentDisposition: options.responseContentDisposition }
          : {}),
      });

      return await getSignedUrl(client, command, {
        expiresIn: expiresInSeconds,
      });
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${SHARED_ERROR_MESSAGES.PRIVATE_S3_PRESIGN_FAILED} (${getErrorMessage(error)})`,
      );
    }
  }

  async deletePrivateFile(key: string): Promise<void> {
    if (!key) {
      return;
    }

    const { client, bucketName } = this._getConfiguredClient();

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucketName,
          Key: key,
        }),
      );
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${SHARED_ERROR_MESSAGES.PRIVATE_S3_DELETE_FAILED} (${getErrorMessage(error)})`,
      );
    }
  }
}
