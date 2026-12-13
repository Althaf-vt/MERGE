import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportActivityType,
  SupportMessageVisibility,
  SupportSenderType,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import { SupportActivityMetadata } from '../../../domain/interfaces/support-activity.types';
import { SupportMessageSnapshot } from '../../../domain/interfaces/support-message.types';
import { SupportTicketDtoMapper } from '../support-ticket-dto.mapper';
import { SupportMessageDtoMapper } from '../support-message-dto.mapper';
import { SupportTicketActivityDtoMapper } from '../support-ticket-activity-dto.mapper';
import { AdminSupportTicketResponseAssembler } from '../admin-support-ticket-response.assembler';

describe('Support response DTO mappers', () => {
  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-20261212-1001',
      userId: 'user-1',
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'sensitive-idempotency-key',
      subject: 'Access issue',
      description: 'Cannot sign in.',
      initialPriority: TicketPriority.P1,
      now: new Date('2026-12-12T10:00:00.000Z'),
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: 'ticket-id' });
  }

  it('maps public ticket data without exposing requester email or idempotency keys', () => {
    const ticket = makeTicket();
    const summary = SupportTicketDtoMapper.toSummaryResponseDto(ticket);
    const detail = SupportTicketDtoMapper.toDetailResponseDto(ticket);

    expect(summary).toMatchObject({
      id: 'ticket-id',
      ticketCode: ticket.ticketCode,
      subject: ticket.subject,
      status: ticket.status,
    });
    expect(summary).not.toHaveProperty('requesterEmail');
    expect(summary).not.toHaveProperty('idempotencyKey');
    expect(summary).not.toHaveProperty('classification');
    expect(summary).not.toHaveProperty('classificationStatus');
    expect(summary).not.toHaveProperty('routingPool');
    expect(summary).not.toHaveProperty('confidence');
    expect(detail).not.toHaveProperty('idempotencyKey');
    expect(detail).not.toHaveProperty('requesterEmail');
    expect(detail).not.toHaveProperty('safetyScore');

    const adminTicketData = SupportTicketDtoMapper.toAdminDetailResponseDto(ticket);
    expect(adminTicketData.assignment).toEqual(ticket.assignment.toJSON());
    expect(adminTicketData.classification).toEqual({
      status: ticket.classification.status,
      topic: ticket.classification.topic,
      category: ticket.classification.category,
      routingPool: ticket.classification.routingPool,
      confidence: ticket.classification.confidence,
      triagedByAdminId: ticket.classification.triagedByAdminId,
      triagedAt: ticket.classification.triagedAt,
    });
    expect(adminTicketData).not.toHaveProperty('requester');

    const adminDetail = AdminSupportTicketResponseAssembler.toAdminDetailResponseDto(
      adminTicketData,
      ticket.userId,
      ticket.requesterEmail,
      {
        id: 'user-1',
        email: ticket.requesterEmail,
        accountStatus: 'ACTIVE',
        kycCompleted: false,
        suspendedUntil: null,
        statusReason: 'private account note',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    );
    expect(adminDetail.requester).toEqual({
      userId: 'user-1',
      email: 'requester@example.com',
      accountStatus: 'ACTIVE',
    });
    expect(adminDetail.requester).not.toHaveProperty('statusReason');

    const fallbackDetail = AdminSupportTicketResponseAssembler.toAdminDetailResponseDto(
      adminTicketData,
      null,
      ticket.requesterEmail,
      null,
    );
    expect(fallbackDetail.requester).toEqual({
      userId: null,
      email: 'requester@example.com',
      accountStatus: null,
    });
  });

  it('replaces public admin identity and never exposes attachment storage keys', () => {
    const message = SupportMessage.restore({
      id: 'message-id',
      ticketId: 'ticket-id',
      visibility: SupportMessageVisibility.PUBLIC,
      senderType: SupportSenderType.ADMIN,
      senderId: 'admin-id',
      senderDisplayAlias: 'Admin Legal Name',
      body: 'We are looking into this.',
      attachments: [
        {
          s3Key: 'support-attachments/ticket-id/private.pdf',
          fileName: 'invoice.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 128,
          scanStatus: AttachmentScanStatus.CLEAN,
        },
      ],
      createdAt: new Date('2026-12-12T10:05:00.000Z'),
    } satisfies SupportMessageSnapshot);

    const response = SupportMessageDtoMapper.toResponseDto(message);
    expect(response.senderDisplayAlias).toBe('MERGE Support');
    expect(response).not.toHaveProperty('senderId');
    expect(response.attachments[0]).not.toHaveProperty('s3Key');
  });

  it('omits activity actor identifiers and raw metadata from responses', () => {
    const metadata: SupportActivityMetadata = { requesterEmail: 'private@example.com' };
    const activity = SupportTicketActivity.restore({
      id: 'activity-id',
      ticketId: 'ticket-id',
      activityType: SupportActivityType.TICKET_CREATED,
      actorType: SupportSenderType.SYSTEM,
      actorId: 'internal-actor-id',
      summary: 'Support ticket created.',
      capacityOverridden: false,
      metadata,
      createdAt: new Date('2026-12-12T10:00:00.000Z'),
    });

    const response = SupportTicketActivityDtoMapper.toResponseDto(activity);
    expect(response).not.toHaveProperty('actorId');
    expect(response).not.toHaveProperty('metadata');
  });
});
