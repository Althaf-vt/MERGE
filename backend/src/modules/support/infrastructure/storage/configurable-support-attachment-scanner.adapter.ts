import { Inject, Injectable } from '@nestjs/common';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  AttachmentScanVerdict,
  CLAMAV_SUPPORT_ATTACHMENT_SCANNER,
  ISupportAttachmentScannerPort,
  MAGIC_BYTES_SUPPORT_ATTACHMENT_SCANNER,
  ScanSupportAttachmentInput,
} from '../../application/interfaces/support-attachment-scanner.interface';

@Injectable()
export class ConfigurableSupportAttachmentScannerAdapter implements ISupportAttachmentScannerPort {
  constructor(
    @Inject(MAGIC_BYTES_SUPPORT_ATTACHMENT_SCANNER)
    private readonly _magicBytesScanner: ISupportAttachmentScannerPort,
    @Inject(CLAMAV_SUPPORT_ATTACHMENT_SCANNER)
    private readonly _clamAvScanner: ISupportAttachmentScannerPort,
  ) {}

  scan(input: ScanSupportAttachmentInput): Promise<AttachmentScanVerdict> {
    if (EnvConfig.support.attachmentScanMode === 'clamav') {
      return this._clamAvScanner.scan(input);
    }

    return this._magicBytesScanner.scan(input);
  }
}
