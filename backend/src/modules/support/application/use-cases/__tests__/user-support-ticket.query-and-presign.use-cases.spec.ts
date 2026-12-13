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
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_ATTACHMENT_STORAGE_SERVICE } from '../../interfaces/support-attachment-storage.interface';
import { GetUserSupportTicketsUseCase } from '../get-user-support-tickets.use-case';
import { GetUserSupportTicketDetailUseCase } from '../get-user-support-ticket-detail.use-case';
import { PresignUserSupportAttachmentUseCase } from '../presign-user-support-attachment.use-case';

describe('User support ticket query and presign use cases', () => {
  function makeTicket(userId = 'user-1'): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-USER-QUERY',
      userId,
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: `query-${userId}`,
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: '507f1f77bcf86cd799439011' });
  }

  function makeMessage(visibility: SupportMessageVisibility): SupportMessage {
    return SupportMessage.restore({
      id: '507f1f77bcf86cd799439012',
      ticketId: '507f1f77bcf86cd799439011',
      visibility,
      senderType: SupportSenderType.ADMIN,
      senderId: 'admin-1',
      senderDisplayAlias: 'Admin Name',
      body: 'A reply.',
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

  it('scopes paginated ticket listings to the requesting user and maps the page', async () => {
    const ticket = makeTicket();
    const tickets = {
      findUserPage: jest.fn().mockResolvedValue({
        items: [ticket],
        page: 2,
        limit: 10,
        total: 11,
        totalPages: 2,
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [GetUserSupportTicketsUseCase, { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets }],
    }).compile();

    const result = await moduleRef.get(GetUserSupportTicketsUseCase).execute('user-1', { page: 2, limit: 10 });

    expect(tickets.findUserPage).toHaveBeenCalledWith({ userId: 'user-1', page: 2, limit: 10 });
    expect(result).toMatchObject({ page: 2, limit: 10, total: 11, items: [{ ticketCode: ticket.ticketCode }] });
    expect(result.items[0]).not.toHaveProperty('requesterEmail');
  });

  it('loads only public messages for an owned ticket detail', async () => {
    const ticket = makeTicket();
    const message = makeMessage(SupportMessageVisibility.PUBLIC);
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const messages = { findByTicketId: jest.fn().mockResolvedValue([message]) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetUserSupportTicketDetailUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
      ],
    }).compile();

    const result = await moduleRef.get(GetUserSupportTicketDetailUseCase).execute('user-1', ticket.id ?? '');

    expect(messages.findByTicketId).toHaveBeenCalledWith(ticket.id, false);
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).not.toHaveProperty('senderId');
    expect(result.messages[0].attachments[0]).not.toHaveProperty('s3Key');
  });

  it('does not disclose a ticket to a different user', async () => {
    const ticket = makeTicket('owner-user');
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const messages = { findByTicketId: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetUserSupportTicketDetailUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
      ],
    }).compile();

    await expect(
      moduleRef.get(GetUserSupportTicketDetailUseCase).execute('other-user', ticket.id ?? ''),
    ).rejects.toThrow();
    expect(messages.findByTicketId).not.toHaveBeenCalled();
  });

  it('presigns a clean public attachment and returns the configured expiry', async () => {
    const ticket = makeTicket();
    const message = makeMessage(SupportMessageVisibility.PUBLIC);
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const messages = { findByIdForTicket: jest.fn().mockResolvedValue(message) };
    const storage = {
      presign: jest.fn().mockResolvedValue('https://signed.example/attachment'),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PresignUserSupportAttachmentUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
        { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useValue: storage },
      ],
    }).compile();

    const result = await moduleRef
      .get(PresignUserSupportAttachmentUseCase)
      .execute('user-1', ticket.id ?? '', message.id ?? '', 0);

    expect(storage.presign).toHaveBeenCalledWith(
      'support-attachments/ticket-id/evidence.pdf',
      AttachmentScanStatus.CLEAN,
    );
    expect(result).toEqual({
      url: 'https://signed.example/attachment',
      expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
    });
  });

  it('does not presign internal-note attachments or out-of-range attachment indexes', async () => {
    const ticket = makeTicket();
    const internalMessage = makeMessage(SupportMessageVisibility.INTERNAL_NOTE);
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const messages = { findByIdForTicket: jest.fn().mockResolvedValue(internalMessage) };
    const storage = { presign: jest.fn().mockResolvedValue('https://signed.example/attachment') };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PresignUserSupportAttachmentUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
        { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useValue: storage },
      ],
    }).compile();
    const useCase = moduleRef.get(PresignUserSupportAttachmentUseCase);

    await expect(useCase.execute('user-1', ticket.id ?? '', internalMessage.id ?? '', 0)).rejects.toThrow();
    expect(storage.presign).not.toHaveBeenCalled();

    messages.findByIdForTicket.mockResolvedValue(makeMessage(SupportMessageVisibility.PUBLIC));
    await expect(useCase.execute('user-1', ticket.id ?? '', internalMessage.id ?? '', 1)).rejects.toThrow();
    expect(storage.presign).not.toHaveBeenCalled();
  });
});
