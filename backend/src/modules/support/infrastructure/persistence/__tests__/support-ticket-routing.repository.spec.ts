import { getConnectionToken, getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Model, Types } from 'mongoose';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import {
  ClassificationStatus,
  SubmissionChannel,
  SupportRoutingPoolKey,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import {
  SUPPORT_ROUND_ROBIN_QUEUE_INDEX,
  SUPPORT_ROUTING_QUEUE_SORT,
} from '../constants/support-ticket-routing.constant';
import { SupportTicketPersistenceMapper } from '../mappers/support-ticket-persistence.mapper';
import { SupportTicketRepository } from '../repositories/support-ticket.repository';
import { SupportTicketDocument, SupportTicketSchema, SupportTicketSchemaClass } from '../schemas/support-ticket.schema';

interface ExplainStage {
  readonly stage: string;
  readonly indexName?: string;
  readonly inputStage?: ExplainStage;
  readonly inputStages?: readonly ExplainStage[];
}

function collectPlanStages(stage: ExplainStage | undefined): ExplainStage[] {
  if (!stage) return [];
  const nested = [
    ...collectPlanStages(stage.inputStage),
    ...(stage.inputStages ?? []).flatMap((child) => collectPlanStages(child)),
  ];
  return [stage, ...nested];
}

describe('SupportTicketRepository routing candidate pages', () => {
  let moduleRef: TestingModule;
  let connection: Connection;
  let model: Model<SupportTicketDocument>;
  let repository: SupportTicketRepository;

  beforeAll(async () => {
    const uri = `mongodb://127.0.0.1:27017/merge_test_support_routing_${process.pid}_${Date.now()}`;
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, { serverSelectionTimeoutMS: 3000 }),
        MongooseModule.forFeature([{ name: SupportTicketSchemaClass.name, schema: SupportTicketSchema }]),
      ],
      providers: [SupportTicketRepository],
    }).compile();
    connection = moduleRef.get<Connection>(getConnectionToken());
    model = moduleRef.get<Model<SupportTicketDocument>>(getModelToken(SupportTicketSchemaClass.name));
    await model.syncIndexes();
    repository = moduleRef.get(SupportTicketRepository);
  });

  afterEach(async () => {
    await model.deleteMany({});
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await moduleRef.close();
  });

  async function seedTicket(overrides: {
    code: string;
    pool?: SupportRoutingPoolKey | null;
    score?: number;
    breached?: boolean;
    dueAt?: Date | null;
    createdAt: Date;
    priority?: TicketPriority;
    status?: TicketStatus;
    assignmentStatus?: TicketAssignmentStatus;
    classificationStatus?: ClassificationStatus;
    id?: Types.ObjectId;
  }): Promise<string> {
    const _id = overrides.id ?? new Types.ObjectId();
    await model.collection.insertOne({
      _id,
      ticketCode: overrides.code,
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: `idem-${overrides.code}`,
      parentTicketId: null,
      relatedEntityRef: null,
      subject: overrides.code,
      description: 'Routing fixture',
      status: overrides.status ?? TicketStatus.OPEN,
      assignment: {
        status: overrides.assignmentStatus ?? TicketAssignmentStatus.UNASSIGNED,
        assignedTo: null,
        assignedAt: null,
        assignmentMethod: null,
        assignedBy: null,
        capacityOverridden: false,
      },
      classification: {
        status: overrides.classificationStatus ?? ClassificationStatus.CLASSIFIED,
        topic: null,
        category: null,
        routingPool: overrides.pool === undefined ? SupportRoutingPoolKey.GENERAL : overrides.pool,
        confidence: 0.9,
        safetyScore: 0.1,
        urgentScore: 0.1,
        severityScore: 0.1,
        hintCategory: null,
        triagedByAdminId: null,
        triagedAt: null,
      },
      priority: overrides.priority ?? TicketPriority.P2,
      effectivePriorityScore: overrides.score ?? 200,
      isEscalated: false,
      sla: {
        firstResponseDueAt: new Date(overrides.createdAt.getTime() + 60_000),
        resolutionDueAt:
          overrides.dueAt === undefined ? new Date(overrides.createdAt.getTime() + 120_000) : overrides.dueAt,
        firstRespondedAt: null,
        slaBreached: overrides.breached ?? false,
        slaFlags: { firstResponseBreachedAt: null, resolutionBreachedAt: null, agedAt: null },
      },
      resolutionSummary: null,
      messageCount: 1,
      lastMessageAt: overrides.createdAt,
      resolvedAt: null,
      reopenedAt: null,
      closedAt: null,
      version: 1,
      createdAt: overrides.createdAt,
      updatedAt: overrides.createdAt,
    });
    return _id.toHexString();
  }

  it('concatenates bounded keyset pages in exact queue order across ties, nulls, stale rows, and pools', async () => {
    const t0 = new Date('2026-12-01T10:00:00Z');
    const t1 = new Date('2026-12-01T11:00:00Z');
    const dueEarly = new Date('2026-12-02T10:00:00Z');
    const dueLate = new Date('2026-12-02T12:00:00Z');
    const lowId = new Types.ObjectId('64b000000000000000000001');
    const highId = new Types.ObjectId('64b000000000000000000002');

    const expectedOrder = [
      await seedTicket({ code: 'G1-HIGH-BREACH', score: 300, breached: true, dueAt: dueLate, createdAt: t1 }),
      await seedTicket({ code: 'G2-TIE-BREACH-NULL', score: 200, breached: true, dueAt: null, createdAt: t1 }),
      await seedTicket({ code: 'G3-TIE-NULL-EARLY', score: 200, breached: false, dueAt: null, createdAt: t0 }),
      await seedTicket({ code: 'G4-TIE-NULL-LATE', score: 200, breached: false, dueAt: null, createdAt: t1 }),
      await seedTicket({
        code: 'G5-TIE-ID-LOW',
        id: lowId,
        score: 200,
        breached: false,
        dueAt: dueEarly,
        createdAt: t0,
      }),
      await seedTicket({
        code: 'G6-TIE-ID-HIGH',
        id: highId,
        score: 200,
        breached: false,
        dueAt: dueEarly,
        createdAt: t0,
      }),
      await seedTicket({ code: 'G7-LOW-SCORE', score: 100, breached: false, dueAt: dueLate, createdAt: t0 }),
    ];

    // Stale/ineligible rows and other pools that must never leak into GENERAL pages.
    await seedTicket({ code: 'STALE-ASSIGNED', assignmentStatus: TicketAssignmentStatus.ASSIGNED, createdAt: t0 });
    await seedTicket({ code: 'STALE-RESOLVED', status: TicketStatus.RESOLVED, createdAt: t0 });
    await seedTicket({ code: 'STALE-PENDING', classificationStatus: ClassificationStatus.PENDING, createdAt: t0 });
    await seedTicket({ code: 'STALE-P0-GENERAL', priority: TicketPriority.P0, score: 400, createdAt: t0 });
    await seedTicket({ code: 'OTHER-BILLING', pool: SupportRoutingPoolKey.BILLING, score: 350, createdAt: t0 });
    const safetyP0 = await seedTicket({
      code: 'SAFETY-P0-TRIAGE',
      pool: SupportRoutingPoolKey.SAFETY,
      priority: TicketPriority.P0,
      classificationStatus: ClassificationStatus.NEEDS_MANUAL_TRIAGE,
      score: 400,
      createdAt: t0,
    });

    const singleReadDocs = await model
      .find(SupportTicketPersistenceMapper.toRoundRobinCandidatesFilter(SupportRoutingPoolKey.GENERAL))
      .sort(SUPPORT_ROUTING_QUEUE_SORT)
      .exec();
    const singleReadIds = singleReadDocs.map((doc) => doc._id.toString());
    expect(singleReadIds).toEqual(expectedOrder);

    for (const pageSize of [1, 2, 3]) {
      const collected: string[] = [];
      let cursor: SupportRoutingPosition | undefined;
      for (;;) {
        const page = await repository.findUnassignedPageForPool(SupportRoutingPoolKey.GENERAL, pageSize, cursor);
        collected.push(...page.candidates.map((t) => t.id ?? ''));
        if (!page.nextPosition) break;
        cursor = page.nextPosition;
      }
      expect(collected).toEqual(singleReadIds);
    }

    const safetyPage = await repository.findUnassignedPageForPool(SupportRoutingPoolKey.SAFETY, 5);
    expect(safetyPage.candidates.map((t) => t.id)).toEqual([safetyP0]);
    expect(safetyPage.nextPosition).toBeNull();
    expect(await repository.findUnassignedPageForPool(SupportRoutingPoolKey.GENERAL, 0)).toEqual({
      candidates: [],
      nextPosition: null,
    });
    await expect(
      repository.findUnassignedPageForPool(SupportRoutingPoolKey.GENERAL, 2, {
        effectivePriorityScore: 200,
        slaBreached: false,
        resolutionDueAt: null,
        createdAt: t0,
        ticketId: 'invalid-object-id',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
  });

  it('uses the support_round_robin_queue partial index without an in-memory sort', async () => {
    const t0 = new Date('2026-12-01T10:00:00Z');
    const nullId = await seedTicket({ code: 'IDX-NULL', score: 200, breached: false, dueAt: null, createdAt: t0 });
    const dateId = await seedTicket({
      code: 'IDX-DATE',
      score: 200,
      breached: false,
      dueAt: new Date('2026-12-02T10:00:00Z'),
      createdAt: t0,
    });

    const positions: Array<SupportRoutingPosition | undefined> = [
      undefined,
      { effectivePriorityScore: 200, slaBreached: false, resolutionDueAt: null, createdAt: t0, ticketId: nullId },
      {
        effectivePriorityScore: 200,
        slaBreached: false,
        resolutionDueAt: new Date('2026-12-02T10:00:00Z'),
        createdAt: t0,
        ticketId: dateId,
      },
    ];

    for (const after of positions) {
      const filter = SupportTicketPersistenceMapper.toRoundRobinContinuationFilter(
        SupportRoutingPoolKey.GENERAL,
        after,
      );
      const explain = (await model.collection
        .find(filter as Record<string, unknown>)
        .sort(SUPPORT_ROUTING_QUEUE_SORT)
        .limit(2)
        .explain('executionStats')) as unknown as { queryPlanner: { winningPlan: ExplainStage } };
      const stages = collectPlanStages(explain.queryPlanner.winningPlan);
      expect(stages.some((s) => s.stage === 'IXSCAN' && s.indexName === SUPPORT_ROUND_ROBIN_QUEUE_INDEX)).toBe(true);
      expect(stages.some((s) => s.stage === 'COLLSCAN' || s.stage === 'SORT')).toBe(false);
    }
  });
});
