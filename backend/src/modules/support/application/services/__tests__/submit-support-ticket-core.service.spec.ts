import { Test } from '@nestjs/testing';
import { EMAIL_SERVICE } from '../../../../../shared/domain/interfaces/email-service.interface';
import { SUPPORT_APPEAL_TOKEN_SERVICE } from '../../../../../shared/domain/interfaces/support-appeal-token.interface';
import { SUPPORT_DEFAULT_SLA_MINUTES } from '../../../domain/constants/support.constants';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportRoutingPoolKey,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import { SUPPORT_MESSAGE_REPOSITORY } from '../../../domain/interfaces/support-message-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  SUPPORT_TRANSACTION_RUNNER,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import { SYSTEM_SETTINGS_FACADE } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ATTACHMENT_STORAGE_SERVICE } from '../../interfaces/support-attachment-storage.interface';
import {
  ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB,
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
} from '../../interfaces/support-job-queue.interface';
import {
  SUPPORT_TICKET_INTAKE_CONFIG,
  SubmitAuthenticatedSupportTicketRequest,
} from '../../interfaces/support-ticket-intake.interface';
import { SubmitSupportTicketCoreService } from '../submit-support-ticket-core.service';

describe('SubmitSupportTicketCoreService', () => {
  const session = {} as SupportTransactionSession;
  const request: SubmitAuthenticatedSupportTicketRequest = {
    userId: 'user-1',
    requesterEmail: 'user@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: 'request-key',
    content: {
      subject: 'Sign-in problem',
      description: 'I cannot sign in to my account.',
    },
  };

  function createFixture(options?: { existingTicket?: SupportTicket | null; failActivity?: boolean }) {
    const order: string[] = [];
    const ticketRepository = {
      findByIdempotencyKey: jest.fn().mockResolvedValue(options?.existingTicket ?? null),
      countActiveByUserId: jest.fn().mockResolvedValue(0),
      countActiveByRequesterEmail: jest.fn().mockResolvedValue(0),
      findById: jest.fn().mockResolvedValue(null),
      create: jest.fn((ticket: SupportTicket) => {
        order.push('ticket');
        return Promise.resolve(ticket);
      }),
    };
    const messageRepository = {
      create: jest.fn((message: unknown) => {
        order.push('message');
        return Promise.resolve(message);
      }),
    };
    const activityRepository = {
      append: jest.fn((activity: unknown) => {
        order.push('activity');
        if (options?.failActivity) return Promise.reject(new Error('activity persistence failed'));
        return Promise.resolve(activity);
      }),
    };
    const transactions = {
      runInTransaction: jest.fn(async <T>(work: (tx: SupportTransactionSession) => Promise<T>) => work(session)),
    };
    const attachmentStorage = {
      upload: jest.fn().mockResolvedValue({
        key: 'support-attachments/ticket-id/evidence.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 64,
      }),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const settings = {
      getSupportPolicy: jest.fn().mockResolvedValue({ supportSlaDefaults: SUPPORT_DEFAULT_SLA_MINUTES }),
    };
    const classification = {
      enqueueClassification: jest.fn(() => {
        order.push('classification');
        return Promise.resolve();
      }),
    };
    const supervisorAlerts = {
      enqueueSupervisorAlert: jest.fn(() => {
        order.push('alert');
        return Promise.resolve();
      }),
    };
    const routingDrains = {
      enqueuePoolDrain: jest.fn(() => {
        order.push('drain');
        return Promise.resolve();
      }),
    };
    const email = {
      sendSupportTicketCreatedEmail: jest.fn(() => {
        order.push('email');
        return Promise.resolve();
      }),
    };
    const appealTokens = {
      signToken: jest.fn().mockReturnValue('tracking-token'),
    };
    const attachmentScans = {
      enqueueAttachmentScan: jest.fn().mockResolvedValue(undefined),
    };

    const moduleRef = Test.createTestingModule({
      providers: [
        SubmitSupportTicketCoreService,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: ticketRepository },
        { provide: SUPPORT_MESSAGE_REPOSITORY, useValue: messageRepository },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: activityRepository },
        { provide: SUPPORT_TRANSACTION_RUNNER, useValue: transactions },
        { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useValue: attachmentStorage },
        { provide: SYSTEM_SETTINGS_FACADE, useValue: settings },
        { provide: ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB, useValue: classification },
        { provide: ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB, useValue: supervisorAlerts },
        { provide: ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB, useValue: routingDrains },
        { provide: EMAIL_SERVICE, useValue: email },
        {
          provide: SUPPORT_TICKET_INTAKE_CONFIG,
          useValue: {
            supportPortalUrl: 'https://example.com/support',
            supportAppealUrl: 'https://example.com/support/appeal',
          },
        },
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: appealTokens },
        { provide: ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB, useValue: attachmentScans },
      ],
    }).compile();

    return moduleRef.then((compiled) => ({
      service: compiled.get<SubmitSupportTicketCoreService>(SubmitSupportTicketCoreService),
      order,
      ticketRepository,
      messageRepository,
      activityRepository,
      transactions,
      attachmentStorage,
      classification,
      supervisorAlerts,
      routingDrains,
      email,
      appealTokens,
    }));
  }

  it('creates ticket, first message, and activity in one transaction and schedules post-commit work', async () => {
    const fixture = await createFixture();
    const result = await fixture.service.submit({
      ...request,
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });

    expect(result.ticket.id).toMatch(/^[a-f\d]{24}$/);
    expect(result.ticket.ticketCode).toMatch(/^MRG-TKT-\d{8}-[A-F0-9]{24}$/);
    expect(result.trackingToken).toBeNull();
    expect(fixture.transactions.runInTransaction).toHaveBeenCalledTimes(1);
    expect(fixture.order).toEqual(['ticket', 'message', 'activity', 'classification', 'email']);
    expect(fixture.ticketRepository.create).toHaveBeenCalledWith(expect.any(SupportTicket), session);
    expect(fixture.messageRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ticketId: result.ticket.id,
        body: request.content.description,
        attachments: [
          expect.objectContaining({
            s3Key: 'support-attachments/ticket-id/evidence.pdf',
            scanStatus: AttachmentScanStatus.PENDING,
          }),
        ],
      }),
      session,
    );
    expect(fixture.activityRepository.append).toHaveBeenCalledWith(expect.any(Object), session);
    expect(fixture.attachmentStorage.upload).toHaveBeenCalledWith(result.ticket.id, Buffer.from('file'));
    expect(fixture.email.sendSupportTicketCreatedEmail).toHaveBeenCalledWith(
      request.requesterEmail,
      result.ticket.ticketCode,
      'https://example.com/support',
    );
  });

  it('hands off deterministic P0 alerts before the classifier queue acknowledges the job', async () => {
    const fixture = await createFixture();
    let releaseClassifier!: () => void;
    let signalClassifierStarted!: () => void;
    const classifierStarted = new Promise<void>((resolve) => {
      signalClassifierStarted = resolve;
    });
    fixture.classification.enqueueClassification.mockImplementation(() => {
      fixture.order.push('classification');
      signalClassifierStarted();
      return new Promise<void>((resolve) => {
        releaseClassifier = resolve;
      });
    });

    const submission = fixture.service.submit({
      ...request,
      content: { subject: 'Need urgent help', description: 'I want to kill myself.' },
    });

    await classifierStarted;
    expect(fixture.order).toEqual(['ticket', 'message', 'activity', 'alert', 'drain', 'classification']);
    expect(fixture.supervisorAlerts.enqueueSupervisorAlert).toHaveBeenCalledTimes(1);
    expect(fixture.routingDrains.enqueuePoolDrain).toHaveBeenCalledWith(SupportRoutingPoolKey.SAFETY);
    expect(fixture.email.sendSupportTicketCreatedEmail).not.toHaveBeenCalled();

    releaseClassifier();
    const result = await submission;

    expect(result.ticket.priority).toBe(TicketPriority.P0);
    expect(result.ticket.classification.routingPool).toBe(SupportRoutingPoolKey.SAFETY);
    expect(fixture.order).toEqual(['ticket', 'message', 'activity', 'alert', 'drain', 'classification', 'email']);
    expect(fixture.supervisorAlerts.enqueueSupervisorAlert).toHaveBeenCalledWith(result.ticket.id);
    expect(fixture.routingDrains.enqueuePoolDrain).toHaveBeenCalledWith(SupportRoutingPoolKey.SAFETY);
  });

  it('returns an owned idempotent retry without repeating side effects', async () => {
    const baseTicket = SupportTicket.create({
      ticketCode: 'MRG-TKT-EXISTING',
      userId: request.userId,
      requesterEmail: request.requesterEmail,
      submissionChannel: request.submissionChannel,
      idempotencyKey: request.idempotencyKey,
      subject: request.content.subject,
      description: request.content.description,
    });
    const existingTicket = SupportTicket.restore({ ...baseTicket.toJSON(), id: 'existing-ticket-id' });
    const fixture = await createFixture({ existingTicket });

    await expect(fixture.service.submit(request)).resolves.toEqual({
      ticket: existingTicket,
      trackingToken: null,
    });
    expect(fixture.transactions.runInTransaction).not.toHaveBeenCalled();
    expect(fixture.classification.enqueueClassification).not.toHaveBeenCalled();
  });

  it('rejects a reused idempotency key from another requester', async () => {
    const baseTicket = SupportTicket.create({
      ticketCode: 'MRG-TKT-EXISTING',
      userId: 'different-user',
      requesterEmail: 'different@example.com',
      submissionChannel: request.submissionChannel,
      idempotencyKey: request.idempotencyKey,
      subject: request.content.subject,
      description: request.content.description,
    });
    const fixture = await createFixture({
      existingTicket: SupportTicket.restore({ ...baseTicket.toJSON(), id: 'existing-ticket-id' }),
    });

    await expect(fixture.service.submit(request)).rejects.toMatchObject({
      message: SUPPORT_ERROR_MESSAGES.IDEMPOTENCY_KEY_CONFLICT,
    });
    expect(fixture.attachmentStorage.upload).not.toHaveBeenCalled();
  });

  it('enforces the configured maximum active ticket count before uploading attachments', async () => {
    const fixture = await createFixture();
    fixture.ticketRepository.countActiveByUserId.mockResolvedValue(5);

    await expect(
      fixture.service.submit({
        ...request,
        attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
      }),
    ).rejects.toMatchObject({
      message: SUPPORT_ERROR_MESSAGES.MAX_ACTIVE_TICKETS_REACHED,
    });
    expect(fixture.attachmentStorage.upload).not.toHaveBeenCalled();
  });

  it('enforces the configured maximum active ticket count for public requester emails', async () => {
    const fixture = await createFixture();
    fixture.ticketRepository.countActiveByRequesterEmail.mockResolvedValue(5);

    await expect(
      fixture.service.submit({
        ...request,
        userId: null,
        submissionChannel: SubmissionChannel.PUBLIC_OTP,
        idempotencyKey: 'public-appeal-request',
        attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
      }),
    ).rejects.toMatchObject({
      message: SUPPORT_ERROR_MESSAGES.MAX_ACTIVE_TICKETS_REACHED,
    });

    expect(fixture.ticketRepository.countActiveByRequesterEmail).toHaveBeenCalledWith(request.requesterEmail);
    expect(fixture.attachmentStorage.upload).not.toHaveBeenCalled();
  });

  it('uses the same ticket-access token in a public intake result and confirmation link', async () => {
    const fixture = await createFixture();
    const result = await fixture.service.submit({
      ...request,
      userId: null,
      submissionChannel: SubmissionChannel.PUBLIC_OTP,
    });

    expect(result.trackingToken).toBe('tracking-token');
    expect(fixture.appealTokens.signToken).toHaveBeenCalledWith({
      email: result.ticket.requesterEmail,
      scope: 'TICKET_ACCESS',
      ticketCode: result.ticket.ticketCode,
    });
    expect(fixture.email.sendSupportTicketCreatedEmail).toHaveBeenCalledWith(
      request.requesterEmail,
      result.ticket.ticketCode,
      `https://example.com/support/appeal?ticketCode=${result.ticket.ticketCode}&token=tracking-token`,
    );
  });

  it('removes uploaded attachments when the atomic ticket transaction fails', async () => {
    const fixture = await createFixture({ failActivity: true });

    await expect(
      fixture.service.submit({
        ...request,
        attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
      }),
    ).rejects.toThrow('activity persistence failed');
    expect(fixture.attachmentStorage.delete).toHaveBeenCalledWith('support-attachments/ticket-id/evidence.pdf');
    expect(fixture.classification.enqueueClassification).not.toHaveBeenCalled();
  });
});
