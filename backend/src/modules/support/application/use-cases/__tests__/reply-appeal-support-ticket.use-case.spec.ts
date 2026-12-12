import { Test } from '@nestjs/testing';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportMessageVisibility,
  SupportSenderType,
} from '../../../domain/enums/support.enums';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../../interfaces/appeal-support-ticket-access.interface';
import { SUPPORT_MESSAGE_REPLY_CORE_SERVICE } from '../../interfaces/support-message-reply-core.interface';
import { SupportMessageDtoMapper } from '../../mappers/support-message-dto.mapper';
import { ReplyAppealSupportTicketUseCase } from '../reply-appeal-support-ticket.use-case';

describe('ReplyAppealSupportTicketUseCase', () => {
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

  it('posts an appeal reply only as a public user message', async () => {
    const ticket = makeTicket();
    const reply = {
      reply: jest.fn().mockResolvedValue(SupportMessageDtoMapper.toResponseDto(makePublicMessage())),
    };
    const appealAccess: IAppealSupportTicketAccessService = {
      getAuthorizedTicket: jest.fn().mockResolvedValue(ticket),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReplyAppealSupportTicketUseCase,
        { provide: APPEAL_SUPPORT_TICKET_ACCESS_SERVICE, useValue: appealAccess },
        { provide: SUPPORT_MESSAGE_REPLY_CORE_SERVICE, useValue: reply },
      ],
    }).compile();

    await moduleRef.get(ReplyAppealSupportTicketUseCase).execute({
      ticketCode,
      trackingToken: 'tracking-token',
      body: 'Additional appeal information.',
    });

    expect(reply.reply).toHaveBeenCalledWith({
      ticketId,
      senderType: SupportSenderType.USER,
      senderId: null,
      visibility: SupportMessageVisibility.PUBLIC,
      body: 'Additional appeal information.',
      attachments: undefined,
    });
  });
});
