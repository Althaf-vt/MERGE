import * as net from 'net';
import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { validateFileMagicBytes } from '../../../../shared/domain/utils/magic-byte-validator.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  AttachmentScanVerdict,
  ISupportAttachmentScannerPort,
  ScanSupportAttachmentInput,
} from '../../application/interfaces/support-attachment-scanner.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { AttachmentScanStatus } from '../../domain/enums/support.enums';
import { SUPPORT_CLAMAV_PROTOCOL } from '../constants/support-clamav.constant';

@Injectable()
export class ClamAvSupportAttachmentScannerAdapter implements ISupportAttachmentScannerPort {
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

    const reply = await this._scanWithClamd(buffer);
    const normalized = reply.replace(/\0/g, '').trim();

    if (normalized.endsWith(SUPPORT_CLAMAV_PROTOCOL.OK_SUFFIX)) {
      return AttachmentScanStatus.CLEAN;
    }
    if (normalized.includes(SUPPORT_CLAMAV_PROTOCOL.FOUND_TOKEN)) {
      return AttachmentScanStatus.QUARANTINED;
    }

    throw new DomainException(
      ErrorCode.SERVICE_UNAVAILABLE,
      SUPPORT_ERROR_MESSAGES.CLAMAV_UNEXPECTED_RESPONSE(normalized),
    );
  }

  private _scanWithClamd(buffer: Buffer): Promise<string> {
    const host = EnvConfig.support.clamavHost;
    const port = EnvConfig.support.clamavPort;
    const timeoutMs = EnvConfig.support.clamavTimeoutMs;

    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      const chunks: Buffer[] = [];
      let settled = false;

      const finish = (err: Error | null, result?: string) => {
        if (settled) {
          return;
        }
        settled = true;
        socket.destroy();
        if (err) {
          reject(err);
        } else {
          resolve(result ?? '');
        }
      };

      socket.setTimeout(timeoutMs);

      socket.on('timeout', () => {
        finish(
          new DomainException(
            ErrorCode.SERVICE_UNAVAILABLE,
            SUPPORT_ERROR_MESSAGES.CLAMAV_SCAN_TIMEOUT(timeoutMs, host, port),
          ),
        );
      });

      socket.on('error', (err) => {
        finish(
          new DomainException(
            ErrorCode.SERVICE_UNAVAILABLE,
            SUPPORT_ERROR_MESSAGES.CLAMAV_CONNECTION_ERROR(host, port, err.message),
          ),
        );
      });

      socket.on('data', (chunk) => {
        chunks.push(chunk);
      });

      socket.on('end', () => {
        finish(null, Buffer.concat(chunks).toString('utf8'));
      });

      socket.connect(port, host, () => {
        socket.write(SUPPORT_CLAMAV_PROTOCOL.ZINSTREAM_HEADER);

        for (let offset = 0; offset < buffer.length; offset += SUPPORT_CLAMAV_PROTOCOL.CHUNK_SIZE_BYTES) {
          const slice = buffer.subarray(offset, offset + SUPPORT_CLAMAV_PROTOCOL.CHUNK_SIZE_BYTES);
          const lengthPrefix = Buffer.alloc(4);
          lengthPrefix.writeUInt32BE(slice.length, 0);
          socket.write(lengthPrefix);
          socket.write(slice);
        }

        socket.write(SUPPORT_CLAMAV_PROTOCOL.STREAM_TERMINATOR);
        socket.end();
      });
    });
  }
}
