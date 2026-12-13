import { Test } from '@nestjs/testing';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../../domain/constants/support.constants';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportMessageVisibility,
  SupportSenderType,
} from '../../../domain/enums/support.enums';
import { SUPPORT_MESSAGE_REPOSITORY } from '../../../domain/interfaces/support-message-repository.interface';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../../interfaces/appeal-support-ticket-access.interface';
import { SUPPORT_ATTACHMENT_STORAGE_SERVICE } from '../../interfaces/support-attachment-storage.interface';
import { PresignAppealSupportAttachmentUseCase } from '../presign-appeal-support-attachment.use-case';

describe('PresignAppealSupportAttachmentUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const ticketCode = 'MRG-TKT-APPEAL';

  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode,
      userId: null,
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.PUBLIC_OTP,
      idempotencyKey: 'appeal-request',
      subject: 'Appeal request',
      description: 'Please review this appeal.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  function makeMessage(visibility: SupportMessageVisibility): SupportMessage {
    return SupportMessage.restore({
      id: '507f1f77bcf86cd799439012',
      ticketId,
      visibility,
      senderType: SupportSenderType.ADMIN,
      senderId: 'admin-1',
      senderDisplayAlias: 'Admin Name',
      body: 'A response.',
      attachments: [
        {
          s3Key: 'support-attachments/ticket-id/evidence.pdf',
          fileName: 'evidence.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 64,
          scanStatus: AttachmentScanStatus.CLEAN,
        },
      ],
      createdAt: new Date('2026-12-12T10:00:00.000Z'),
    });
  }

  it('presigns clean attachments only from public appeal messages', async () => {
    const ticket = makeTicket();
    const message = makeMessage(SupportMessageVisibility.PUBLIC);
    const messages = { findByIdForTicket: jest.fn().mockResolvedValue(message) };
    const storage = { presign: jest.fn().mockResolvedValue('https://signed.example/attachment') };
    const appealAccess: IAppealSupportTicketAccessService = {
      getAuthorizedTicket: jest.fn().mockResolvedValue(ticket),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PresignAppealSupportAttachmentUseCase,
        { provide: APPEAL_SUPPORT_TICKET_ACCESS_SERVICE, useValue: appealAccess },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
        { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useValue: storage },
      ],
    }).compile();

    const result = await moduleRef
      .get(PresignAppealSupportAttachmentUseCase)
      .execute(ticketCode, 'tracking-token', message.id ?? '', 0);

    expect(messages.findByIdForTicket).toHaveBeenCalledWith(message.id, ticketId);
    expect(storage.presign).toHaveBeenCalledWith(message.attachments[0].s3Key, AttachmentScanStatus.CLEAN);
    expect(result).toEqual({
      url: 'https://signed.example/attachment',
      expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
    });

    messages.findByIdForTicket.mockResolvedValue(makeMessage(SupportMessageVisibility.INTERNAL_NOTE));
    await expect(
      moduleRef.get(PresignAppealSupportAttachmentUseCase).execute(ticketCode, 'tracking-token', message.id ?? '', 0),
    ).rejects.toThrow();
    expect(storage.presign).toHaveBeenCalledTimes(1);
  });
});
