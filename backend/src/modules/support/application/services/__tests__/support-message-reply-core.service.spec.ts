import { Test } from '@nestjs/testing';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportMessageVisibility,
  SupportSenderType,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import { SUPPORT_MESSAGE_REPOSITORY } from '../../../domain/interfaces/support-message-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  SUPPORT_TRANSACTION_RUNNER,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import { SUPPORT_ATTACHMENT_STORAGE_SERVICE } from '../../interfaces/support-attachment-storage.interface';
import { RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE } from '../../interfaces/resume-support-ticket-from-user-reply.use-case.interface';
import { ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB } from '../../interfaces/support-job-queue.interface';
import { SupportMessageReplyCoreService } from '../support-message-reply-core.service';

describe('SupportMessageReplyCoreService', () => {
  const session = {} as SupportTransactionSession;
  const ticketId = '507f1f77bcf86cd799439011';

  function makeTicket(status: TicketStatus): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-REPLY',
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'reply-fixture',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    if (status === TicketStatus.WAITING_FOR_USER) ticket.requestUserInformation();
    if (status === TicketStatus.RESOLVED) ticket.resolve({ resolutionSummary: 'Resolved.' });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  async function createFixture(ticket: SupportTicket, failActivity = false) {
    const order: string[] = [];
    const tickets = {
      findById: jest.fn().mockResolvedValue(ticket),
      saveWithOptimisticLock: jest.fn((changed: SupportTicket) => {
        order.push('ticket');
        return Promise.resolve(changed);
      }),
    };
    const messages = {
      create: jest.fn((message: SupportMessage) => {
        order.push('message');
        return Promise.resolve(SupportMessage.restore({ ...message.toJSON(), id: 'message-id' }));
      }),
    };
    const activities = {
      append: jest.fn((activity: SupportTicketActivity) => {
        order.push('activity');
        if (failActivity) return Promise.reject(new Error('activity persistence failed'));
        return Promise.resolve(activity);
      }),
    };
    const transactions = {
      runInTransaction: jest.fn(async <T>(work: (tx: SupportTransactionSession) => Promise<T>) => work(session)),
    };
    const storage = {
      upload: jest.fn(() => {
        order.push('upload');
        return Promise.resolve({
          key: 'support-attachments/ticket-id/evidence.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 64,
        });
      }),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const resume = {
      execute: jest.fn(() => {
        order.push('resume');
        return Promise.resolve({});
      }),
    };
    const attachmentScans = {
      enqueueAttachmentScan: jest.fn().mockResolvedValue(undefined),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        SupportMessageReplyCoreService,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messages },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: activities },
        { provide: SUPPORT_TRANSACTION_RUNNER, useValue: transactions },
        { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useValue: storage },
        { provide: RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE, useValue: resume },
        { provide: ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB, useValue: attachmentScans },
      ],
    }).compile();

    return {
      service: moduleRef.get(SupportMessageReplyCoreService),
      order,
      tickets,
      messages,
      activities,
      storage,
      resume,
    };
  }

  it('records a public user reply atomically and resumes a waiting ticket afterward', async () => {
    const fixture = await createFixture(makeTicket(TicketStatus.WAITING_FOR_USER));
    const response = await fixture.service.reply({
      ticketId,
      senderType: SupportSenderType.USER,
      senderId: 'user-1',
      visibility: SupportMessageVisibility.PUBLIC,
      body: 'Here is the requested information.',
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });

    expect(fixture.order).toEqual(['upload', 'ticket', 'message', 'activity', 'resume']);
    expect(fixture.tickets.saveWithOptimisticLock).toHaveBeenCalledWith(
      expect.objectContaining({ messageCount: 2 }),
      expect.any(Number),
      session,
    );
    expect(fixture.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ticketId,
        visibility: SupportMessageVisibility.PUBLIC,
        senderType: SupportSenderType.USER,
        attachments: [
          expect.objectContaining({
            s3Key: 'support-attachments/ticket-id/evidence.pdf',
            scanStatus: AttachmentScanStatus.PENDING,
          }),
        ],
      }),
      session,
    );
    expect(fixture.resume.execute).toHaveBeenCalledWith(ticketId);
    expect(response.senderDisplayAlias).toBe(SupportSenderType.USER);
    expect(response.attachments[0]).not.toHaveProperty('s3Key');
  });

  it('records an admin public first response and starts an open ticket in the same transaction', async () => {
    const fixture = await createFixture(makeTicket(TicketStatus.OPEN));
    const repliedAt = new Date();

    await fixture.service.reply({
      ticketId,
      senderType: SupportSenderType.ADMIN,
      senderId: 'admin-1',
      visibility: SupportMessageVisibility.PUBLIC,
      body: 'We are looking into this.',
    });

    const [savedTicket] = fixture.tickets.saveWithOptimisticLock.mock.calls[0];
    expect(savedTicket.status).toBe(TicketStatus.IN_PROGRESS);
    expect(savedTicket.sla.firstRespondedAt).toBeInstanceOf(Date);
    expect(savedTicket.sla.firstRespondedAt?.getTime()).toBeGreaterThanOrEqual(repliedAt.getTime());
    expect(fixture.order).toEqual(['ticket', 'message', 'activity']);
  });

  it('does not count an internal note as a public first response or start an open ticket', async () => {
    const fixture = await createFixture(makeTicket(TicketStatus.OPEN));

    await fixture.service.reply({
      ticketId,
      senderType: SupportSenderType.ADMIN,
      senderId: 'admin-1',
      visibility: SupportMessageVisibility.INTERNAL_NOTE,
      body: 'Internal investigation note.',
    });

    const [savedTicket] = fixture.tickets.saveWithOptimisticLock.mock.calls[0];
    expect(savedTicket.status).toBe(TicketStatus.OPEN);
    expect(savedTicket.sla.firstRespondedAt).toBeNull();
  });

  it('cleans uploaded files if the message transaction fails', async () => {
    const fixture = await createFixture(makeTicket(TicketStatus.IN_PROGRESS), true);

    await expect(
      fixture.service.reply({
        ticketId,
        senderType: SupportSenderType.USER,
        senderId: 'user-1',
        visibility: SupportMessageVisibility.PUBLIC,
        body: 'A reply with an attachment.',
        attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
      }),
    ).rejects.toThrow('activity persistence failed');

    expect(fixture.storage.delete).toHaveBeenCalledWith('support-attachments/ticket-id/evidence.pdf');
    expect(fixture.resume.execute).not.toHaveBeenCalled();
  });

  it('does not upload files for a terminal user ticket', async () => {
    const fixture = await createFixture(makeTicket(TicketStatus.RESOLVED));

    await expect(
      fixture.service.reply({
        ticketId,
        senderType: SupportSenderType.USER,
        senderId: 'user-1',
        visibility: SupportMessageVisibility.PUBLIC,
        body: 'Follow-up reply.',
      }),
    ).rejects.toThrow();
    expect(fixture.storage.upload).not.toHaveBeenCalled();
  });
});
