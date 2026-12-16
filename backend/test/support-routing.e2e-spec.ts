import { ChildProcess, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { Connection } from 'mongoose';
import { SharedModule } from '../src/shared.module';
import { AdminPermission, AdminRole } from '../src/shared/domain/enums/admin-rbac.enums';
import {
  EMAIL_SERVICE,
  ISupportSupervisorAlertEmailSender,
} from '../src/shared/domain/interfaces/email-service.interface';
import { EmailVO } from '../src/shared/domain/value-objects/email.vo';
import { ADMIN_AUDIT_LOG_REPOSITORY } from '../src/modules/admin/domain/interfaces/admin-audit-log-repository.interface';
import { IAdminAuditLogRepository } from '../src/modules/admin/domain/interfaces/admin-audit-log-repository.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../src/modules/admin/domain/enums/admin-audit.enums';
import { AdminAggregate } from '../src/modules/admin/domain/entities/admin.entity';
import { AdminStatus, AdminSuspensionUnit } from '../src/modules/admin/domain/enums/admin.enums';
import { ADMIN_REPOSITORY, IAdminRepository } from '../src/modules/admin/domain/interfaces/admin-repository.interface';
import {
  ISuspendAdminUseCase,
  SUSPEND_ADMIN_USE_CASE,
} from '../src/modules/admin/application/interfaces/admin-status.use-case.interface';
import { SupportModule } from '../src/modules/support/support.module';
import { SupportTicket } from '../src/modules/support/domain/entities/support-ticket.entity';
import {
  ClassificationSource,
  ClassificationStatus,
  SubmissionChannel,
  SupportTopic,
  TicketAssignmentStatus,
  TicketPriority,
} from '../src/modules/support/domain/enums/support.enums';
import { ISupportTicketActivityRepository } from '../src/modules/support/domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../src/modules/support/domain/interfaces/support-ticket-activity-repository.interface';
import { ISupportTicketRepository } from '../src/modules/support/domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from '../src/modules/support/domain/interfaces/support-ticket-repository.interface';
import {
  ISupportAgentWorkloadRepository,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
} from '../src/modules/support/domain/interfaces/support-workload-pool-repository.interface';
import {
  ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE,
  IAssignSupportTicketManuallyUseCase,
} from '../src/modules/support/application/interfaces/assign-support-ticket-manually.use-case.interface';
import {
  IReplaySupportAssignmentAuditUseCase,
  REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE,
} from '../src/modules/support/application/interfaces/replay-support-assignment-audit.use-case.interface';
import {
  ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
  IEnqueueSupportTicketClassificationJob,
} from '../src/modules/support/application/interfaces/support-job-queue.interface';
import {
  ITicketClassifierPort,
  TICKET_CLASSIFIER_PORT,
} from '../src/modules/support/application/interfaces/ticket-classifier-port.interface';
import { SUPPORT_QUEUE_NAME } from '../src/modules/support/infrastructure/queue/constants/support-jobs.constant';
import { SupportJobProcessor } from '../src/modules/support/infrastructure/queue/support-job.processor';
import { SupportJobScheduler } from '../src/modules/support/infrastructure/queue/support-job.scheduler';

const DEFAULT_MONGOD_BIN = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close(() => reject(new Error('Failed to bind ephemeral port')));
        return;
      }
      const { port } = address;
      server.close(() => resolve(port));
    });
  });
}

async function waitUntil(predicate: () => Promise<boolean>, timeoutMs = 15000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Condition not met within ${timeoutMs}ms`);
}

describe('Support routing e2e (MongoDB replica-set + Redis + BullMQ)', () => {
  jest.setTimeout(60000);

  let mongodProcess: ChildProcess | undefined;
  let mongoDataDir = '';
  let redisClient: Redis;
  let app: INestApplication;
  let connection: Connection;
  const sentEmails: Array<{ to: string; ticketReference: string }> = [];

  beforeAll(async () => {
    process.env.REDIS_URI = 'redis://127.0.0.1:6379/15';
    process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'e2e-support-routing-secret';

    redisClient = new Redis(process.env.REDIS_URI);
    await redisClient.flushdb();

    const port = await getFreePort();
    mongoDataDir = mkdtempSync(join(tmpdir(), 'merge-support-e2e-'));
    const mongodBin = process.env.MONGOD_BIN || (existsSync(DEFAULT_MONGOD_BIN) ? DEFAULT_MONGOD_BIN : 'mongod');
    mongodProcess = spawn(
      mongodBin,
      ['--replSet', 'rs0', '--port', String(port), '--dbpath', mongoDataDir, '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: 'ignore' },
    );

    const directUri = `mongodb://127.0.0.1:${port}/merge_e2e_support?directConnection=true`;
    const mongooseDriver = await import('mongoose');
    let conn: Connection | undefined;
    await waitUntil(async () => {
      try {
        conn = await mongooseDriver.createConnection(directUri, { serverSelectionTimeoutMS: 500 }).asPromise();
        const admin = conn.db?.admin();
        if (!admin) return false;
        const hello = await admin.command({ hello: 1 });
        if (!hello.setName || !hello.isWritablePrimary) {
          try {
            await admin.command({
              replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${port}` }] },
            });
          } catch {
            // Initiation may already be in progress.
          }
          await conn.close();
          return false;
        }
        await conn.close();
        return true;
      } catch {
        if (conn) await conn.close().catch(() => undefined);
        return false;
      }
    }, 20000);

    const fakeEmail: ISupportSupervisorAlertEmailSender = {
      sendSupportSupervisorAlertEmail: jest.fn((to: string, ticketReference: string) => {
        sentEmails.push({ to, ticketReference });
        return Promise.resolve();
      }),
    };
    const syntheticClassifier: ITicketClassifierPort = {
      classify: jest.fn((req) => {
        const isP0 = req.sanitizedSubject.includes('P0');
        return Promise.resolve({
          topic: isP0 ? SupportTopic.SAFETY_URGENT_SAFETY : SupportTopic.BILLING_PAYMENT_FAILED,
          confidence: 0.98,
          safetyScore: isP0 ? 0.95 : 0.05,
          urgentScore: isP0 ? 0.9 : 0.1,
          severityScore: isP0 ? 0.9 : 0.2,
          source: ClassificationSource.PRIMARY_AI,
          model: 'synthetic-e2e',
        });
      }),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        EventEmitterModule.forRoot(),
        MongooseModule.forRoot(`${directUri}&replicaSet=rs0`),
        SharedModule,
        SupportModule,
      ],
    })
      .overrideProvider(EMAIL_SERVICE)
      .useValue(fakeEmail)
      .overrideProvider(TICKET_CLASSIFIER_PORT)
      .useValue(syntheticClassifier)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
    connection = app.get<Connection>(getConnectionToken());
  });

  afterEach(async () => {
    sentEmails.length = 0;
    const queue = app?.get<Queue>(getQueueToken(SUPPORT_QUEUE_NAME), { strict: false });
    if (queue) {
      await waitUntil(async () => (await queue.getActiveCount()) === 0, 5000).catch(() => undefined);
    }
    if (connection?.db) {
      const cols = await connection.db.collections();
      await Promise.all(cols.map((col) => col.deleteMany({})));
    }
    await redisClient.flushdb();
  });

  afterAll(async () => {
    if (app) await app.close();
    if (redisClient) await redisClient.quit();
    if (mongodProcess && mongodProcess.exitCode === null) {
      const exited = new Promise<void>((resolve) => mongodProcess?.once('exit', () => resolve()));
      mongodProcess.kill();
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
    }
    if (mongoDataDir) {
      rmSync(mongoDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  });

  it('routes a ticket end-to-end through BullMQ workers, MongoDB transactions, and fake supervisor email', async () => {
    const adminRepo = app.get<IAdminRepository>(ADMIN_REPOSITORY, { strict: false });
    const ticketRepo = app.get<ISupportTicketRepository>(SUPPORT_TICKET_REPOSITORY, { strict: false });
    const workloadRepo = app.get<ISupportAgentWorkloadRepository>(SUPPORT_AGENT_WORKLOAD_REPOSITORY, { strict: false });
    const enqueueClassification = app.get<IEnqueueSupportTicketClassificationJob>(
      ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
      { strict: false },
    );

    const agent = await adminRepo.create(
      new AdminAggregate({
        email: new EmailVO('e2e-agent@example.com'),
        passwordHash: '$2b$10$e2eDummyPasswordHashForTestingOnly1234567890123456',
        fullName: 'E2E Support Agent',
        role: AdminRole.ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: [
          AdminPermission.SUPPORT_VIEW,
          AdminPermission.SUPPORT_MANAGE,
          AdminPermission.SUPPORT_ASSIGN,
          AdminPermission.SUPPORT_SAFETY_REVIEW,
          AdminPermission.BILLING_VIEW,
        ],
        isAvailableForSupport: true,
      }),
    );

    const createdTicket = await ticketRepo.create(
      SupportTicket.create({
        ticketCode: 'MRG-TKT-E2E-1001',
        userId: 'user-e2e-1',
        requesterEmail: 'requester@example.com',
        submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
        idempotencyKey: 'e2e-idem-1001',
        subject: 'Urgent P0 account safety issue',
        description: 'Needs immediate classification, routing, and supervisor alert',
      }),
    );
    const ticketId = createdTicket.id ?? '';
    await enqueueClassification.enqueueClassification(ticketId);

    await waitUntil(async () => {
      const updated = await ticketRepo.findById(ticketId);
      return (
        updated?.classification.status === ClassificationStatus.CLASSIFIED &&
        updated.assignment.status === TicketAssignmentStatus.ASSIGNED &&
        sentEmails.some((e) => e.to === 'e2e-agent@example.com')
      );
    });

    const finalTicket = await ticketRepo.findById(ticketId);
    expect(finalTicket?.priority).toBe(TicketPriority.P0);
    expect(finalTicket?.assignment.assignedTo).toBe(agent.id);
    expect(sentEmails).toContainEqual({
      to: 'e2e-agent@example.com',
      ticketReference: 'MRG-TKT-E2E-1001',
    });
    const workload = await workloadRepo.findByAdminId(agent.id ?? '');
    expect(workload?.activeCount).toBe(1);
    expect(app.get(SupportJobProcessor, { strict: false })).toBeDefined();
    expect(app.get(SupportJobScheduler, { strict: false })).toBeDefined();
  });

  it('replays and deduplicates persisted assignment audits and requeues tickets on Admin suspension', async () => {
    const adminRepo = app.get<IAdminRepository>(ADMIN_REPOSITORY, { strict: false });
    const ticketRepo = app.get<ISupportTicketRepository>(SUPPORT_TICKET_REPOSITORY, { strict: false });
    const workloadRepo = app.get<ISupportAgentWorkloadRepository>(SUPPORT_AGENT_WORKLOAD_REPOSITORY, { strict: false });
    const activityRepo = app.get<ISupportTicketActivityRepository>(SUPPORT_TICKET_ACTIVITY_REPOSITORY, {
      strict: false,
    });
    const auditRepo = app.get<IAdminAuditLogRepository>(ADMIN_AUDIT_LOG_REPOSITORY, { strict: false });
    const manualAssign = app.get<IAssignSupportTicketManuallyUseCase>(ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE, {
      strict: false,
    });
    // Tracked synthetic fixture call pending the Support ticket API operator follow-up.
    const replayAudit = app.get<IReplaySupportAssignmentAuditUseCase>(REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE, {
      strict: false,
    });
    const suspendAdmin = app.get<ISuspendAdminUseCase>(SUSPEND_ADMIN_USE_CASE, { strict: false });

    const supervisor = await adminRepo.create(
      new AdminAggregate({
        email: new EmailVO('e2e-supervisor@example.com'),
        passwordHash: '$2b$10$e2eDummyPasswordHashForTestingOnly1234567890123456',
        fullName: 'E2E Supervisor',
        role: AdminRole.SUPER_ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: [AdminPermission.SUPPORT_ASSIGN, AdminPermission.SUPPORT_MANAGE],
      }),
    );
    const agent = await adminRepo.create(
      new AdminAggregate({
        email: new EmailVO('e2e-worker@example.com'),
        passwordHash: '$2b$10$e2eDummyPasswordHashForTestingOnly1234567890123456',
        fullName: 'E2E Worker',
        role: AdminRole.ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.BILLING_VIEW],
        isAvailableForSupport: true,
      }),
    );

    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-E2E-1002',
      userId: 'user-e2e-2',
      requesterEmail: 'requester2@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'e2e-idem-1002',
      subject: 'Billing card charge failed',
      description: 'Assignment audit + suspension eligibility test',
    });
    ticket.applyClassification({
      topic: SupportTopic.BILLING_PAYMENT_FAILED,
      priority: TicketPriority.P2,
      slaWindow: { firstResponseMinutes: 60, resolutionMinutes: 240 },
      confidence: 0.97,
      safetyScore: 0.05,
      urgentScore: 0.1,
      severityScore: 0.2,
    });
    const savedTicket = await ticketRepo.create(ticket);
    const ticketId = savedTicket.id ?? '';

    await manualAssign.execute({
      ticketId,
      actorId: supervisor.id ?? '',
      assigneeId: agent.id ?? '',
    });

    const activities = await activityRepo.findByTicketId(ticketId);
    expect(activities).toHaveLength(1);
    const activityId = activities[0].id ?? '';

    // Replay the persisted assignment audit twice and verify AdminAuditLog deduplicates on supportActivityId.
    await replayAudit.execute(activityId);
    await replayAudit.execute(activityId);
    await waitUntil(async () => {
      const logs = await auditRepo.findAllPaginated({
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        resourceId: ticketId,
      });
      return logs.total === 1;
    });
    const deduplicated = await auditRepo.findAllPaginated({
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
    });
    expect(deduplicated.total).toBe(1);
    expect(deduplicated.data[0]?.supportActivityId).toBe(activityId);
    expect(deduplicated.data[0]?.action).toBe(AdminAuditAction.SUPPORT_TICKET_ASSIGNED);

    // Same-assignee no-op should not create a second activity or audit row.
    await manualAssign.execute({
      ticketId,
      actorId: supervisor.id ?? '',
      assigneeId: agent.id ?? '',
    });
    const afterNoOpActivities = await activityRepo.findByTicketId(ticketId);
    expect(afterNoOpActivities).toHaveLength(1);
    const afterNoOpAudits = await auditRepo.findAllPaginated({
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
    });
    expect(afterNoOpAudits.total).toBe(1);

    // Suspending the assigned Admin fires AdminSupportEligibilityChangedEvent -> Support listener releases assignment.
    await suspendAdmin.execute(
      agent.id ?? '',
      { duration: 1, unit: AdminSuspensionUnit.DAYS, reason: 'E2E compliance review' },
      supervisor.id ?? '',
    );

    await waitUntil(async () => {
      const updated = await ticketRepo.findById(ticketId);
      const wl = await workloadRepo.findByAdminId(agent.id ?? '');
      return updated?.assignment.status === TicketAssignmentStatus.UNASSIGNED && wl?.activeCount === 0;
    });
  });
});
