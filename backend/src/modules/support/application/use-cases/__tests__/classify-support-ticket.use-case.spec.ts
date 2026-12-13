import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ISystemSettingsFacade } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  ClassificationSource,
  ClassificationStatus,
  SubmissionChannel,
  SupportActivityType,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import {
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../../domain/interfaces/support-classification.types';
import { ISupportTicketActivityRepository } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { ISupportTicketRepository } from '../../../domain/interfaces/support-ticket-repository.interface';
import { ClassifySupportTicketUseCase } from '../classify-support-ticket.use-case';

function makeSupportPolicy() {
  return {
    supportMaxActiveTicketsPerAdmin: 10,
    supportWaitingForUserAutoResolveDays: 5,
    supportResolvedAutoCloseDays: 7,
    supportSlaDefaults: {
      P0: { firstResponseMinutes: 12, resolutionMinutes: 95 },
      P1: { firstResponseMinutes: 48, resolutionMinutes: 360 },
      P2: { firstResponseMinutes: 180, resolutionMinutes: 960 },
      P3: { firstResponseMinutes: 900, resolutionMinutes: 3000 },
    },
  };
}

function makeTicket(subject: string, description: string, status = ClassificationStatus.PENDING): SupportTicket {
  const base = SupportTicket.create({
    ticketCode: 'MRG-TKT-20261209-2001',
    userId: 'user-1',
    requesterEmail: 'user@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: 'idem-2001',
    subject,
    description,
  });
  const snapshot = base.toJSON();
  return SupportTicket.restore({
    ...snapshot,
    id: 'ticket-2001',
    classification: { ...snapshot.classification, status },
  });
}

describe('ClassifySupportTicketUseCase', () => {
  let findByIdMock: jest.Mock<Promise<SupportTicket | null>, [string]>;
  let saveWithLockMock: jest.Mock<Promise<SupportTicket>, [SupportTicket, number]>;
  let appendActivityMock: jest.Mock<Promise<SupportTicketActivity>, [SupportTicketActivity]>;
  let classifyMock: jest.Mock<Promise<TicketClassificationPrediction | null>, [TicketClassifierRequest]>;
  let useCase: ClassifySupportTicketUseCase;

  beforeEach(() => {
    findByIdMock = jest.fn<Promise<SupportTicket | null>, [string]>();
    saveWithLockMock = jest
      .fn<Promise<SupportTicket>, [SupportTicket, number]>()
      .mockImplementation((ticket: SupportTicket) => Promise.resolve(ticket));
    appendActivityMock = jest
      .fn<Promise<SupportTicketActivity>, [SupportTicketActivity]>()
      .mockImplementation((activity: SupportTicketActivity) => Promise.resolve(activity));
    classifyMock = jest.fn<Promise<TicketClassificationPrediction | null>, [TicketClassifierRequest]>();

    const ticketRepo: ISupportTicketRepository = {
      create: jest.fn(),
      findById: findByIdMock,
      findByTicketCode: jest.fn(),
      findByIdempotencyKey: jest.fn(),
      countActiveByUserId: jest.fn(),
      countActiveByRequesterEmail: jest.fn(),
      findUserPage: jest.fn(),
      findAdminQueuePage: jest.fn(),
      getOperationalMetrics: jest.fn(),
      findUnassignedPageForPool: jest.fn(),
      findDueForFirstResponseBreach: jest.fn(),
      findDueForResolutionBreach: jest.fn(),
      findUnassignedForAgingSweep: jest.fn(),
      findWaitingForUserAutoResolve: jest.fn(),
      findResolvedForAutoClose: jest.fn(),
      findActiveAssignedToAdmin: jest.fn(),
      findNonTerminalAssignedToAdmin: jest.fn(),
      findPendingClassification: jest.fn(),
      findSupervisorAlertRecoveryCandidates: jest.fn(),
      saveWithOptimisticLock: saveWithLockMock,
      assignUnassignedAtomically: jest.fn(),
    };
    const activityRepo: ISupportTicketActivityRepository = {
      findById: jest.fn(),
      append: appendActivityMock,
      findByTicketId: jest.fn(),
    };
    const settingsFacade: ISystemSettingsFacade = {
      getSnapshot: jest.fn(),
      getPublicSettings: jest.fn(),
      isMaintenanceModeActive: jest.fn(),
      getGeneralPolicy: jest.fn(),
      getAuthPolicy: jest.fn(),
      getMonetizationPolicy: jest.fn(),
      getAiFeaturesPolicy: jest.fn(),
      getModerationPolicy: jest.fn(),
      getSupportPolicy: () => Promise.resolve(makeSupportPolicy()),
      getNotificationPolicy: jest.fn(),
    };

    useCase = new ClassifySupportTicketUseCase(ticketRepo, activityRepo, settingsFacade, { classify: classifyMock });
  });

  it('throws RESOURCE_NOT_FOUND when the ticket does not exist', async () => {
    findByIdMock.mockResolvedValue(null);

    await expect(useCase.execute('missing-id')).rejects.toMatchObject({
      code: ErrorCode.RESOURCE_NOT_FOUND,
    });
  });

  it('returns idempotently when ticket classification is already non-pending', async () => {
    const alreadyClassified = makeTicket('Billing', 'Payment failed', ClassificationStatus.CLASSIFIED);
    findByIdMock.mockResolvedValue(alreadyClassified);

    const result = await useCase.execute('ticket-2001');

    expect(result.classificationStatus).toBe(ClassificationStatus.CLASSIFIED);
    expect(classifyMock).not.toHaveBeenCalled();
    expect(saveWithLockMock).not.toHaveBeenCalled();
  });

  it('short-circuits external AI and routes deterministic P0 safety risks immediately', async () => {
    const ticket = makeTicket('Urgent', 'Someone is threatening to kill me tonight');
    findByIdMock.mockResolvedValue(ticket);

    const result = await useCase.execute('ticket-2001');

    expect(classifyMock).not.toHaveBeenCalled();
    expect(result.classificationStatus).toBe(ClassificationStatus.CLASSIFIED);
    expect(result.priority).toBe(TicketPriority.P0);
    expect(result.routingPool).toBe(SupportRoutingPoolKey.SAFETY);
    expect(result.requiresSupervisorAlert).toBe(true);
    expect(ticket.sla.resolutionDueAt.getTime() - ticket.createdAt.getTime()).toBe(95 * 60_000);
    expect(appendActivityMock.mock.calls[0]?.[0].activityType).toBe(SupportActivityType.CLASSIFICATION_APPLIED);
  });

  it('marks NEEDS_MANUAL_TRIAGE without external AI call when high-risk KYC markers appear', async () => {
    const ticket = makeTicket('KYC doc', 'Here is my aadhaar number 1234 5678 9012');
    findByIdMock.mockResolvedValue(ticket);

    const result = await useCase.execute('ticket-2001');

    expect(classifyMock).not.toHaveBeenCalled();
    expect(result.classificationStatus).toBe(ClassificationStatus.NEEDS_MANUAL_TRIAGE);
    expect(result.requiresSupervisorAlert).toBe(false);
    expect(appendActivityMock.mock.calls[0]?.[0].activityType).toBe(SupportActivityType.MANUAL_TRIAGE_REQUIRED);
  });

  it('sanitizes PII before calling classifier port and applies SLA + routing pool', async () => {
    const ticket = makeTicket(
      'Payment failed for user@example.com',
      'Razorpay charged my account +91 98765 43210 but subscription stays inactive',
    );
    findByIdMock.mockResolvedValue(ticket);
    classifyMock.mockResolvedValue({
      topic: SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE,
      confidence: 0.91,
      safetyScore: 0.02,
      urgentScore: 0.85,
      severityScore: 2,
      source: ClassificationSource.PRIMARY_AI,
      model: 'gemini-decision-1',
    });

    const result = await useCase.execute('ticket-2001');

    expect(classifyMock).toHaveBeenCalledTimes(1);
    expect(classifyMock.mock.calls[0]?.[0].sanitizedSubject).toBe('Payment failed for [REDACTED_EMAIL]');
    expect(classifyMock.mock.calls[0]?.[0].sanitizedDescription).toContain('[REDACTED_PHONE]');
    expect(result.classificationStatus).toBe(ClassificationStatus.CLASSIFIED);
    expect(result.routingPool).toBe(SupportRoutingPoolKey.BILLING);
    expect(result.priority).toBe(TicketPriority.P1);
    expect(result.source).toBe(ClassificationSource.PRIMARY_AI);
  });

  it('degrades cleanly to NEEDS_MANUAL_TRIAGE if the classifier port throws', async () => {
    const ticket = makeTicket('App crash', 'Screen goes blank after opening profile');
    findByIdMock.mockResolvedValue(ticket);
    classifyMock.mockRejectedValue(new DomainException(ErrorCode.SERVICE_UNAVAILABLE, 'Gemini down'));

    const result = await useCase.execute('ticket-2001');

    expect(result.classificationStatus).toBe(ClassificationStatus.NEEDS_MANUAL_TRIAGE);
    expect(appendActivityMock.mock.calls[0]?.[0].activityType).toBe(SupportActivityType.MANUAL_TRIAGE_REQUIRED);
  });

  it.each([
    [TicketPriority.P0, SupportTopic.SAFETY_URGENT_SAFETY, 0, 12, 95],
    [TicketPriority.P1, SupportTopic.GENERAL_OTHER_INQUIRY, 2, 48, 360],
    [TicketPriority.P2, SupportTopic.BILLING_PAYMENT_FAILED, 0, 180, 960],
    [TicketPriority.P3, SupportTopic.GENERAL_OTHER_INQUIRY, 0, 900, 3000],
  ])(
    'applies the configured %s SLA after classification',
    async (priority, topic, severityScore, first, resolution) => {
      const ticket = makeTicket('Help request', 'Please review my request.');
      findByIdMock.mockResolvedValue(ticket);
      classifyMock.mockResolvedValue({
        topic,
        severityScore,
        confidence: 0.95,
        safetyScore: 0.02,
        urgentScore: 0.02,
        source: ClassificationSource.PRIMARY_AI,
        model: 'gemini-decision-1',
      });

      expect((await useCase.execute('ticket-2001')).priority).toBe(priority);
      expect(ticket.sla.firstResponseDueAt.getTime() - ticket.createdAt.getTime()).toBe(first * 60_000);
      expect(ticket.sla.resolutionDueAt.getTime() - ticket.createdAt.getTime()).toBe(resolution * 60_000);
    },
  );
});
