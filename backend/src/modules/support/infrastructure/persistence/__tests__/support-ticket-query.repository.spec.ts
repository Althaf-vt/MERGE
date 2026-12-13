import { getConnectionToken, getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Model, Types } from 'mongoose';
import {
  AdminSupportQueueView,
  ClassificationStatus,
  SubmissionChannel,
  TicketAssignmentMethod,
  TicketAssignmentStatus,
  TicketCategory,
  TicketPriority,
  SupportMessageVisibility,
  SupportSenderType,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import { SupportTicketOperationalMetricsQuery } from '../../../domain/interfaces/support-ticket.types';
import {
  SupportMessageDocument,
  SupportMessageSchema,
  SupportMessageSchemaClass,
} from '../schemas/support-message.schema';
import { SupportTicketDocument, SupportTicketSchema, SupportTicketSchemaClass } from '../schemas/support-ticket.schema';
import { SupportMessageRepository } from '../repositories/support-message.repository';
import { SupportTicketRepository } from '../repositories/support-ticket.repository';

interface TicketOverrides {
  readonly code: string;
  readonly userId?: string;
  readonly requesterEmail?: string;
  readonly status?: TicketStatus;
  readonly priority?: TicketPriority;
  readonly isEscalated?: boolean;
  readonly assignedTo?: string | null;
  readonly classificationStatus?: ClassificationStatus;
  readonly category?: TicketCategory | null;
  readonly firstRespondedAt?: Date | null;
  readonly firstResponseDueAt?: Date;
  readonly resolutionDueAt?: Date;
  readonly resolvedAt?: Date | null;
  readonly slaBreached?: boolean;
  readonly reopenedAt?: Date | null;
  readonly createdAt?: Date;
}

describe('Support persistence queries', () => {
  let moduleRef: TestingModule;
  let connection: Connection;
  let ticketModel: Model<SupportTicketDocument>;
  let messageModel: Model<SupportMessageDocument>;
  let tickets: SupportTicketRepository;
  let messages: SupportMessageRepository;

  beforeAll(async () => {
    const uri = `mongodb://127.0.0.1:27017/merge_test_support_queries_${process.pid}_${Date.now()}`;
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, { serverSelectionTimeoutMS: 3000 }),
        MongooseModule.forFeature([
          { name: SupportTicketSchemaClass.name, schema: SupportTicketSchema },
          { name: SupportMessageSchemaClass.name, schema: SupportMessageSchema },
        ]),
      ],
      providers: [SupportTicketRepository, SupportMessageRepository],
    }).compile();
    connection = moduleRef.get<Connection>(getConnectionToken());
    ticketModel = moduleRef.get<Model<SupportTicketDocument>>(getModelToken(SupportTicketSchemaClass.name));
    messageModel = moduleRef.get<Model<SupportMessageDocument>>(getModelToken(SupportMessageSchemaClass.name));
    await Promise.all([ticketModel.syncIndexes(), messageModel.syncIndexes()]);
    tickets = moduleRef.get(SupportTicketRepository);
    messages = moduleRef.get(SupportMessageRepository);
  });

  afterEach(async () => {
    await Promise.all([ticketModel.deleteMany({}), messageModel.deleteMany({})]);
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await moduleRef.close();
  });

  async function seedTicket(overrides: TicketOverrides): Promise<string> {
    const createdAt = overrides.createdAt ?? new Date('2026-12-01T10:00:00Z');
    const _id = new Types.ObjectId();
    await ticketModel.collection.insertOne({
      _id,
      ticketCode: overrides.code,
      userId: overrides.userId ?? 'user-1',
      requesterEmail: overrides.requesterEmail ?? 'requester@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: `idempotency-${overrides.code}`,
      parentTicketId: null,
      relatedEntityRef: null,
      subject: overrides.code,
      description: 'Support query fixture',
      status: overrides.status ?? TicketStatus.OPEN,
      assignment: {
        status: overrides.assignedTo ? TicketAssignmentStatus.ASSIGNED : TicketAssignmentStatus.UNASSIGNED,
        assignedTo: overrides.assignedTo ?? null,
        assignedAt: overrides.assignedTo ? createdAt : null,
        assignmentMethod: overrides.assignedTo ? TicketAssignmentMethod.MANUAL : null,
        assignedBy: null,
        capacityOverridden: false,
      },
      classification: {
        status: overrides.classificationStatus ?? ClassificationStatus.CLASSIFIED,
        topic: null,
        category: overrides.category ?? null,
        routingPool: null,
        confidence: null,
        safetyScore: null,
        urgentScore: null,
        severityScore: null,
        hintCategory: null,
        triagedByAdminId: null,
        triagedAt: null,
      },
      priority: overrides.priority ?? TicketPriority.P2,
      effectivePriorityScore: 200,
      isEscalated: overrides.isEscalated ?? false,
      sla: {
        firstResponseDueAt: overrides.firstResponseDueAt ?? new Date('2026-12-02T10:00:00Z'),
        resolutionDueAt: overrides.resolutionDueAt ?? new Date('2026-12-03T10:00:00Z'),
        firstRespondedAt: overrides.firstRespondedAt ?? null,
        slaBreached: overrides.slaBreached ?? false,
        slaFlags: { firstResponseBreachedAt: null, resolutionBreachedAt: null, agedAt: null },
      },
      resolutionSummary: null,
      messageCount: 1,
      lastMessageAt: createdAt,
      resolvedAt: overrides.resolvedAt ?? null,
      reopenedAt: overrides.reopenedAt ?? null,
      closedAt: null,
      version: 1,
      createdAt,
      updatedAt: createdAt,
    });
    return _id.toHexString();
  }

  it('counts active email-owned tickets case-insensitively and ignores terminal tickets', async () => {
    await seedTicket({ code: 'EMAIL-OPEN', requesterEmail: 'requester@example.com' });
    await seedTicket({
      code: 'EMAIL-WAITING',
      requesterEmail: 'requester@example.com',
      status: TicketStatus.WAITING_FOR_USER,
    });
    await seedTicket({
      code: 'EMAIL-RESOLVED',
      requesterEmail: 'requester@example.com',
      status: TicketStatus.RESOLVED,
    });
    await seedTicket({ code: 'OTHER-EMAIL', requesterEmail: 'other@example.com' });

    await expect(tickets.countActiveByRequesterEmail(' Requester@Example.com ')).resolves.toBe(2);
  });

  it('pages user tickets and applies each logical admin queue view with safety and triage gating', async () => {
    const manualTriage = await seedTicket({
      code: 'MANUAL',
      classificationStatus: ClassificationStatus.NEEDS_MANUAL_TRIAGE,
    });
    const unassigned = await seedTicket({ code: 'UNASSIGNED' });
    const assigned = await seedTicket({ code: 'ASSIGNED', assignedTo: 'admin-1', status: TicketStatus.IN_PROGRESS });
    const waiting = await seedTicket({ code: 'WAITING', assignedTo: 'admin-1', status: TicketStatus.WAITING_FOR_USER });
    const safety = await seedTicket({ code: 'SAFETY', priority: TicketPriority.P0 });
    const escalated = await seedTicket({ code: 'ESCALATED', isEscalated: true });
    const due = await seedTicket({
      code: 'DUE',
      firstResponseDueAt: new Date('2026-12-01T09:00:00Z'),
    });

    const userPage = await tickets.findUserPage({ userId: 'user-1', page: 1, limit: 2 });
    expect(userPage.items).toHaveLength(2);
    expect(userPage.total).toBe(7);
    expect((await tickets.findUserPage({ userId: 'other-user', page: 1, limit: 2 })).items).toHaveLength(0);

    const common = {
      page: 1,
      limit: 20,
      adminId: 'admin-1',
      canReviewSafety: true,
      canTriage: true,
      slaDueBefore: new Date('2026-12-01T10:00:00Z'),
    };
    const queueCases: Array<{ view: AdminSupportQueueView; expected: string }> = [
      { view: AdminSupportQueueView.NEEDS_MANUAL_TRIAGE, expected: manualTriage },
      { view: AdminSupportQueueView.UNASSIGNED, expected: unassigned },
      { view: AdminSupportQueueView.ASSIGNED_ACTIVE, expected: assigned },
      { view: AdminSupportQueueView.WAITING_FOR_USER, expected: waiting },
      { view: AdminSupportQueueView.ESCALATED_SAFETY, expected: safety },
      { view: AdminSupportQueueView.SLA_DUE_OR_BREACHED, expected: due },
    ];
    for (const testCase of queueCases) {
      const page = await tickets.findAdminQueuePage({ ...common, view: testCase.view });
      expect(page.items.map((ticket) => ticket.id)).toContain(testCase.expected);
    }
    const safetyQueue = await tickets.findAdminQueuePage({
      ...common,
      view: AdminSupportQueueView.ESCALATED_SAFETY,
    });
    expect(safetyQueue.items.map((ticket) => ticket.id)).toContain(escalated);

    const restrictedPage = await tickets.findAdminQueuePage({
      ...common,
      view: AdminSupportQueueView.ALL,
      canReviewSafety: false,
      canTriage: false,
    });
    const restrictedIds = restrictedPage.items.map((ticket) => ticket.id);
    expect(restrictedIds).not.toContain(safety);
    expect(restrictedIds).not.toContain(escalated);
    expect(restrictedIds).not.toContain(manualTriage);
  });

  it('aggregates operational measures from persisted ticket data', async () => {
    const createdAt = new Date('2026-12-01T10:00:00Z');
    await seedTicket({
      code: 'METRIC-RESOLVED',
      assignedTo: 'admin-1',
      status: TicketStatus.RESOLVED,
      priority: TicketPriority.P1,
      category: TicketCategory.ACCOUNT_ACCESS,
      createdAt,
      firstRespondedAt: new Date('2026-12-01T10:05:00Z'),
      resolvedAt: new Date('2026-12-01T11:00:00Z'),
      slaBreached: true,
      reopenedAt: new Date('2026-12-02T10:00:00Z'),
    });
    await seedTicket({
      code: 'METRIC-WAITING',
      assignedTo: 'admin-1',
      status: TicketStatus.WAITING_FOR_USER,
      priority: TicketPriority.P1,
      category: TicketCategory.ACCOUNT_ACCESS,
      createdAt,
    });
    await seedTicket({
      code: 'METRIC-ACTIVE',
      assignedTo: 'admin-1',
      status: TicketStatus.IN_PROGRESS,
      priority: TicketPriority.P1,
      category: TicketCategory.ACCOUNT_ACCESS,
      createdAt,
    });
    await seedTicket({
      code: 'METRIC-OLDER-ACTIVE',
      assignedTo: 'admin-2',
      status: TicketStatus.IN_PROGRESS,
      priority: TicketPriority.P2,
      createdAt: new Date('2026-11-30T10:00:00Z'),
    });

    const query: SupportTicketOperationalMetricsQuery = {
      from: new Date('2026-12-01T00:00:00Z'),
      to: new Date('2026-12-04T00:00:00Z'),
      asOf: new Date('2026-12-02T10:00:00Z'),
    };
    const metrics = await tickets.getOperationalMetrics(query);

    expect(metrics.totalTicketCount).toBe(3);
    expect(metrics.slaBreachCount).toBe(1);
    expect(metrics.activeWorkloadByAdmin).toEqual([
      { adminId: 'admin-1', activeCount: 1 },
      { adminId: 'admin-2', activeCount: 1 },
    ]);
    expect(metrics.reopenedTicketCount).toBe(1);
    expect(metrics.responseTimesByPriorityAndCategory).toEqual([
      {
        priority: TicketPriority.P1,
        category: TicketCategory.ACCOUNT_ACCESS,
        firstResponseCount: 1,
        averageFirstResponseTimeMs: 5 * 60_000,
        resolutionCount: 1,
        averageResolutionTimeMs: 60 * 60_000,
      },
    ]);
  });

  it('finds a message only when both its ID and owning ticket ID match', async () => {
    const messageId = new Types.ObjectId();
    const ticketId = new Types.ObjectId().toHexString();
    await messageModel.create({
      _id: messageId,
      ticketId,
      visibility: SupportMessageVisibility.PUBLIC,
      senderType: SupportSenderType.USER,
      senderId: 'user-1',
      senderDisplayAlias: 'Requester',
      body: 'A message',
      attachments: [],
    });

    await expect(messages.findByIdForTicket(messageId.toHexString(), ticketId)).resolves.toMatchObject({
      id: messageId.toHexString(),
      ticketId,
    });
    await expect(
      messages.findByIdForTicket(messageId.toHexString(), new Types.ObjectId().toHexString()),
    ).resolves.toBeNull();
    await expect(messages.findByIdForTicket('not-an-object-id', ticketId)).resolves.toBeNull();
  });
});
