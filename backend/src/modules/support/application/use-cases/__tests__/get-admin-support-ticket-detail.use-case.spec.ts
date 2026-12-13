import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { USER_MANAGEMENT_FACADE } from '../../../../users/application/interfaces/user-management-facade.interface';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportActivityType,
  SupportMessageVisibility,
  SupportSenderType,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import { SUPPORT_MESSAGE_REPOSITORY } from '../../../domain/interfaces/support-message-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { GetAdminSupportTicketDetailUseCase } from '../get-admin-support-ticket-detail.use-case';

describe('GetAdminSupportTicketDetailUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-ADMIN-DETAIL',
      userId: 'user-1',
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'admin-detail',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId, priority: TicketPriority.P0 });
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

  it('authorizes sensitive tickets before reading internal messages and activity', async () => {
    const ticket = makeTicket();
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) };
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const messages = {
      findByTicketId: jest
        .fn()
        .mockResolvedValue([
          makeMessage(SupportMessageVisibility.PUBLIC),
          makeMessage(SupportMessageVisibility.INTERNAL_NOTE),
        ]),
    };
    const activities = {
      findByTicketId: jest.fn().mockResolvedValue([
        SupportTicketActivity.create({
          ticketId,
          activityType: SupportActivityType.TICKET_CREATED,
          actorType: SupportSenderType.SYSTEM,
          summary: 'Ticket created.',
        }),
      ]),
    };
    const users = {
      getUserById: jest.fn().mockResolvedValue({
        id: 'user-1',
        email: 'current@example.com',
        accountStatus: 'ACTIVE',
        kycCompleted: false,
        suspendedUntil: null,
        statusReason: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAdminSupportTicketDetailUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: activities },
        { provide: USER_MANAGEMENT_FACADE, useValue: users },
      ],
    }).compile();

    const result = await moduleRef.get(GetAdminSupportTicketDetailUseCase).execute('admin-1', ticketId);

    expect(authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_SAFETY_REVIEW],
    });
    expect(messages.findByTicketId).toHaveBeenCalledWith(ticketId, true);
    expect(result.ticket.requester).toEqual({
      userId: 'user-1',
      email: 'current@example.com',
      accountStatus: 'ACTIVE',
    });
    expect(result.messages).toHaveLength(2);
    expect(result.activities).toHaveLength(1);

    authorization.isAdminAuthorizedForSupport.mockResolvedValue(false);
    await expect(moduleRef.get(GetAdminSupportTicketDetailUseCase).execute('admin-1', ticketId)).rejects.toThrow();
    expect(messages.findByTicketId).toHaveBeenCalledTimes(1);
  });
});
