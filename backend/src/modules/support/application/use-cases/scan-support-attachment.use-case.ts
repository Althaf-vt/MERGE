import { Inject, Injectable } from '@nestjs/common';
import { AttachmentScanStatus } from '../../domain/enums/support.enums';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  IScanSupportAttachmentUseCase,
  ScanSupportAttachmentCommand,
  ScanSupportAttachmentResult,
} from '../interfaces/scan-support-attachment.use-case.interface';
import {
  ISupportAttachmentScannerPort,
  SUPPORT_ATTACHMENT_SCANNER_PORT,
} from '../interfaces/support-attachment-scanner.interface';

@Injectable()
export class ScanSupportAttachmentUseCase implements IScanSupportAttachmentUseCase {
  constructor(
    @Inject(SUPPORT_MESSAGE_REPOSITORY)
    private readonly _messageRepo: ISupportMessageRepository,
    @Inject(SUPPORT_ATTACHMENT_SCANNER_PORT)
    private readonly _scanner: ISupportAttachmentScannerPort,
  ) {}

  async execute(command: ScanSupportAttachmentCommand): Promise<ScanSupportAttachmentResult> {
    const message = await this._messageRepo.findByIdForTicket(command.messageId, command.ticketId);
    if (!message) {
      return { scannedCount: 0, cleanCount: 0, quarantinedCount: 0 };
    }

    const pendingAttachments = message.attachments.filter((att) => att.scanStatus === AttachmentScanStatus.PENDING);
    if (pendingAttachments.length === 0) {
      return { scannedCount: 0, cleanCount: 0, quarantinedCount: 0 };
    }

    let scannedCount = 0;
    let cleanCount = 0;
    let quarantinedCount = 0;

    for (const attachment of pendingAttachments) {
      const verdict = await this._scanner.scan({
        s3Key: attachment.s3Key,
        mimeType: attachment.mimeType,
        ticketId: command.ticketId,
      });

      const updated = await this._messageRepo.updateAttachmentScanStatus(command.messageId, attachment.s3Key, verdict);
      if (updated) {
        scannedCount += 1;
        if (verdict === AttachmentScanStatus.CLEAN) {
          cleanCount += 1;
        } else {
          quarantinedCount += 1;
        }
      }
    }

    return { scannedCount, cleanCount, quarantinedCount };
  }
}
