import { Injectable } from '@nestjs/common';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  AttachmentScanVerdict,
  ISupportAttachmentScannerPort,
  ScanSupportAttachmentInput,
} from '../../application/interfaces/support-attachment-scanner.interface';
import { ClamAvSupportAttachmentScannerAdapter } from './clamav-support-attachment-scanner.adapter';
import { MagicBytesSupportAttachmentScannerAdapter } from './magic-bytes-support-attachment-scanner.adapter';

@Injectable()
export class ConfigurableSupportAttachmentScannerAdapter implements ISupportAttachmentScannerPort {
  constructor(
    private readonly _magicBytesScanner: MagicBytesSupportAttachmentScannerAdapter,
    private readonly _clamAvScanner: ClamAvSupportAttachmentScannerAdapter,
  ) {}

  scan(input: ScanSupportAttachmentInput): Promise<AttachmentScanVerdict> {
    if (EnvConfig.support.attachmentScanMode === 'clamav') {
      return this._clamAvScanner.scan(input);
    }

    return this._magicBytesScanner.scan(input);
  }
}
