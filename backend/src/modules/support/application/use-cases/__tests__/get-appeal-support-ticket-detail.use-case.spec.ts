import { Test } from '@nestjs/testing';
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
import { GetAppealSupportTicketDetailUseCase } from '../get-appeal-support-ticket-detail.use-case';

describe('GetAppealSupportTicketDetailUseCase', () => {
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

  function makePublicMessage(): SupportMessage {
    return SupportMessage.restore({
      id: '507f1f77bcf86cd799439012',
      ticketId,
      visibility: SupportMessageVisibility.PUBLIC,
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

  it('returns only public messages for an authorized ticket lookup', async () => {
    const ticket = makeTicket();
    const messages = { findByTicketId: jest.fn().mockResolvedValue([makePublicMessage()]) };
    const appealAccess: IAppealSupportTicketAccessService = {
      getAuthorizedTicket: jest.fn().mockResolvedValue(ticket),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAppealSupportTicketDetailUseCase,
        { provide: APPEAL_SUPPORT_TICKET_ACCESS_SERVICE, useValue: appealAccess },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
      ],
    }).compile();

    const result = await moduleRef.get(GetAppealSupportTicketDetailUseCase).execute(ticketCode, 'tracking-token');

    expect(messages.findByTicketId).toHaveBeenCalledWith(ticketId, false);
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).not.toHaveProperty('senderId');
    expect(result.messages[0].attachments[0]).not.toHaveProperty('s3Key');
  });
});
