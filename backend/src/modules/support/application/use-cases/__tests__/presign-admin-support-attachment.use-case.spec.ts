import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../../domain/constants/support.constants';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportMessageVisibility,
  SupportSenderType,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import { SUPPORT_MESSAGE_REPOSITORY } from '../../../domain/interfaces/support-message-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_ATTACHMENT_STORAGE_SERVICE } from '../../interfaces/support-attachment-storage.interface';
import { PresignAdminSupportAttachmentUseCase } from '../presign-admin-support-attachment.use-case';

describe('PresignAdminSupportAttachmentUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const messageId = '507f1f77bcf86cd799439012';

  function makeTicket(priority = TicketPriority.P2): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-ADMIN-ATTACHMENT',
      userId: 'user-1',
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'admin-attachment',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId, priority });
  }

  function makeMessage(visibility: SupportMessageVisibility): SupportMessage {
    return SupportMessage.restore({
      id: messageId,
      ticketId,
      visibility,
      senderType: SupportSenderType.ADMIN,
      senderId: 'admin-1',
      senderDisplayAlias: 'MERGE Support',
      body: 'Attachment details.',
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

  async function createFixture(ticket = makeTicket(), message = makeMessage(SupportMessageVisibility.INTERNAL_NOTE)) {
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) };
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const messages = { findByIdForTicket: jest.fn().mockResolvedValue(message) };
    const storage = { presign: jest.fn().mockResolvedValue('https://signed.example/attachment') };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PresignAdminSupportAttachmentUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
        { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useValue: storage },
      ],
    }).compile();

    return {
      useCase: moduleRef.get(PresignAdminSupportAttachmentUseCase),
      authorization,
      tickets,
      messages,
      storage,
    };
  }

  it('presigns attachments on internal notes for authorized admins', async () => {
    const message = makeMessage(SupportMessageVisibility.INTERNAL_NOTE);
    const fixture = await createFixture(makeTicket(), message);

    const result = await fixture.useCase.execute({
      ticketId,
      adminId: 'admin-1',
      messageId,
      attachmentIndex: 0,
    });

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_VIEW],
    });
    expect(fixture.messages.findByIdForTicket).toHaveBeenCalledWith(messageId, ticketId);
    expect(fixture.storage.presign).toHaveBeenCalledWith(message.attachments[0].s3Key, AttachmentScanStatus.CLEAN);
    expect(result).toEqual({
      url: 'https://signed.example/attachment',
      expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
    });
  });

  it('requires safety review and rejects access before reading a P0 attachment', async () => {
    const fixture = await createFixture(makeTicket(TicketPriority.P0));
    fixture.authorization.isAdminAuthorizedForSupport.mockResolvedValue(false);

    await expect(
      fixture.useCase.execute({ ticketId, adminId: 'admin-1', messageId, attachmentIndex: 0 }),
    ).rejects.toThrow(SUPPORT_ERROR_MESSAGES.SAFETY_REVIEW_PERMISSION_REQUIRED);

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_SAFETY_REVIEW],
    });
    expect(fixture.messages.findByIdForTicket).not.toHaveBeenCalled();
    expect(fixture.storage.presign).not.toHaveBeenCalled();
  });

  it('rejects invalid attachment indexes without presigning', async () => {
    const fixture = await createFixture();

    await expect(
      fixture.useCase.execute({ ticketId, adminId: 'admin-1', messageId, attachmentIndex: -1 }),
    ).rejects.toThrow(SUPPORT_ERROR_MESSAGES.ATTACHMENT_NOT_FOUND);

    expect(fixture.storage.presign).not.toHaveBeenCalled();
  });
});
