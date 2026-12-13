import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { AttachmentScanStatus, SupportMessageVisibility, SupportSenderType } from '../../../domain/enums/support.enums';
import { ISupportMessageRepository } from '../../../domain/interfaces/support-message-repository.interface';
import { ISupportAttachmentScannerPort } from '../../interfaces/support-attachment-scanner.interface';
import { ScanSupportAttachmentUseCase } from '../scan-support-attachment.use-case';

describe('ScanSupportAttachmentUseCase', () => {
  const createDeps = () => {
    const findByIdForTicketMock = jest.fn();
    const updateAttachmentScanStatusMock = jest.fn();
    const scanMock = jest.fn();

    const messageRepo: jest.Mocked<ISupportMessageRepository> = {
      create: jest.fn(),
      findByIdForTicket: findByIdForTicketMock,
      findByTicketId: jest.fn(),
      updateAttachmentScanStatus: updateAttachmentScanStatusMock,
      findPendingAttachmentScans: jest.fn(),
    };
    const scanner: jest.Mocked<ISupportAttachmentScannerPort> = {
      scan: scanMock,
    };
    return {
      findByIdForTicketMock,
      updateAttachmentScanStatusMock,
      scanMock,
      useCase: new ScanSupportAttachmentUseCase(messageRepo, scanner),
    };
  };

  it('returns zero counts when the message does not exist', async () => {
    const { findByIdForTicketMock, scanMock, useCase } = createDeps();
    findByIdForTicketMock.mockResolvedValueOnce(null);

    const result = await useCase.execute({ ticketId: 'tkt-1', messageId: 'msg-1' });

    expect(result).toEqual({ scannedCount: 0, cleanCount: 0, quarantinedCount: 0 });
    expect(scanMock).not.toHaveBeenCalled();
  });

  it('skips already-scanned attachments and scans only PENDING ones', async () => {
    const { findByIdForTicketMock, updateAttachmentScanStatusMock, scanMock, useCase } = createDeps();
    const message = SupportMessage.restore({
      id: 'msg-1',
      ticketId: 'tkt-1',
      visibility: SupportMessageVisibility.PUBLIC,
      senderType: SupportSenderType.USER,
      senderId: 'user-1',
      senderDisplayAlias: 'Requester',
      body: 'Here are two files',
      attachments: [
        {
          s3Key: 'support/tkt-1/already-clean.png',
          fileName: 'already-clean.png',
          mimeType: 'image/png',
          sizeBytes: 1024,
          scanStatus: AttachmentScanStatus.CLEAN,
        },
        {
          s3Key: 'support/tkt-1/new-doc.pdf',
          fileName: 'new-doc.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2048,
          scanStatus: AttachmentScanStatus.PENDING,
        },
        {
          s3Key: 'support/tkt-1/bad-file.jpg',
          fileName: 'bad-file.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 512,
          scanStatus: AttachmentScanStatus.PENDING,
        },
      ],
      createdAt: new Date(),
    });

    findByIdForTicketMock.mockResolvedValueOnce(message);
    scanMock.mockResolvedValueOnce(AttachmentScanStatus.CLEAN).mockResolvedValueOnce(AttachmentScanStatus.QUARANTINED);
    updateAttachmentScanStatusMock.mockResolvedValue(true);

    const result = await useCase.execute({ ticketId: 'tkt-1', messageId: 'msg-1' });

    expect(scanMock).toHaveBeenCalledTimes(2);
    expect(scanMock).toHaveBeenNthCalledWith(1, {
      s3Key: 'support/tkt-1/new-doc.pdf',
      mimeType: 'application/pdf',
      ticketId: 'tkt-1',
    });
    expect(scanMock).toHaveBeenNthCalledWith(2, {
      s3Key: 'support/tkt-1/bad-file.jpg',
      mimeType: 'image/jpeg',
      ticketId: 'tkt-1',
    });
    expect(updateAttachmentScanStatusMock).toHaveBeenCalledWith(
      'msg-1',
      'support/tkt-1/new-doc.pdf',
      AttachmentScanStatus.CLEAN,
    );
    expect(updateAttachmentScanStatusMock).toHaveBeenCalledWith(
      'msg-1',
      'support/tkt-1/bad-file.jpg',
      AttachmentScanStatus.QUARANTINED,
    );
    expect(result).toEqual({ scannedCount: 2, cleanCount: 1, quarantinedCount: 1 });
  });

  it('propagates scanner failures so queue workers can retry', async () => {
    const { findByIdForTicketMock, updateAttachmentScanStatusMock, scanMock, useCase } = createDeps();
    const message = SupportMessage.restore({
      id: 'msg-1',
      ticketId: 'tkt-1',
      visibility: SupportMessageVisibility.PUBLIC,
      senderType: SupportSenderType.USER,
      senderId: 'user-1',
      senderDisplayAlias: 'Requester',
      body: 'Attachment',
      attachments: [
        {
          s3Key: 'support/tkt-1/file.png',
          fileName: 'file.png',
          mimeType: 'image/png',
          sizeBytes: 1024,
          scanStatus: AttachmentScanStatus.PENDING,
        },
      ],
      createdAt: new Date(),
    });

    findByIdForTicketMock.mockResolvedValueOnce(message);
    scanMock.mockRejectedValueOnce(new Error('ClamAV daemon unavailable'));

    await expect(useCase.execute({ ticketId: 'tkt-1', messageId: 'msg-1' })).rejects.toThrow(
      'ClamAV daemon unavailable',
    );
    expect(updateAttachmentScanStatusMock).not.toHaveBeenCalled();
  });
});
