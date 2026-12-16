import { ChildProcess, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { S3Client } from '@aws-sdk/client-s3';
import { Model } from 'mongoose';
import { Server } from 'node:http';
import Redis from 'ioredis';
import request from 'supertest';
import { DomainExceptionFilter } from '../src/shared/presentation/filters/domain-exception.filter';
import { API_ENDPOINTS } from '../src/shared/presentation/constants/api-endpoints.constant';
import { EMAIL_SERVICE, IEmailService } from '../src/shared/domain/interfaces/email-service.interface';
import { ITokenservice, TOKEN_SERVICE } from '../src/shared/domain/interfaces/token-service.interface';
import { IUserSessionService, USER_SESSION_SERVICE } from '../src/shared/domain/interfaces/user-session.interface';
import { AdminPermission, AdminRole } from '../src/shared/domain/enums/admin-rbac.enums';
import { EmailVO } from '../src/shared/domain/value-objects/email.vo';
import {
  ADMIN_SESSION_SERVICE,
  IAdminSessionService,
} from '../src/modules/admin/domain/interfaces/admin-session.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../src/modules/admin/domain/interfaces/admin-repository.interface';
import { AdminAggregate } from '../src/modules/admin/domain/entities/admin.entity';
import { AdminStatus } from '../src/modules/admin/domain/enums/admin.enums';
import {
  AdminAuditLogDocument,
  AdminAuditLogSchemaClass,
} from '../src/modules/admin/infrastructure/persistence/admin-audit-log.schema';
import {
  USER_MANAGEMENT_FACADE,
  IUserManagementFacade,
} from '../src/modules/users/application/interfaces/user-management-facade.interface';
import {
  SYSTEM_SETTINGS_FACADE,
  ISystemSettingsFacade,
} from '../src/modules/system-settings/application/interfaces/system-settings-facade.interface';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../src/modules/support/domain/interfaces/support-ticket-repository.interface';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../src/modules/support/domain/interfaces/support-message-repository.interface';
import {
  ISupportTicketActivityRepository,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../src/modules/support/domain/interfaces/support-ticket-activity-repository.interface';
import {
  AttachmentScanStatus,
  SupportActivityType,
  SupportMessageVisibility,
  SupportTopic,
  TicketPriority,
} from '../src/modules/support/domain/enums/support.enums';
import {
  TICKET_CLASSIFIER_PORT,
  ITicketClassifierPort,
} from '../src/modules/support/application/interfaces/ticket-classifier-port.interface';
import {
  SupportTicketDetailResponseDto,
  SupportMessageResponseDto,
} from '../src/modules/support/application/dtos/support-ticket-response.dto';
import { AdminAuditAction, AdminAuditResourceType } from '../src/modules/admin/domain/enums/admin-audit.enums';
import {
  SupportMessageDocument,
  SupportMessageSchemaClass,
} from '../src/modules/support/infrastructure/persistence/schemas/support-message.schema';

const DEFAULT_MONGOD_BIN = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const TEST_USER_ID = '507f1f77bcf86cd799439011';
const TEST_USER_EMAIL = 'support-user-e2e@example.com';
const REDIS_TEST_URI = 'redis://127.0.0.1:6379/14';
const TEST_ADMIN_PASSWORD_HASH = '$2b$10$e2eDummyPasswordHashForTestingOnly1234567890123456';

interface ApiEnvelope<T> {
  data: T;
}

interface AppealOtpResult {
  verified: boolean;
  appealToken: string | null;
}

interface AppealTicketResult {
  ticket: SupportTicketDetailResponseDto;
  trackingToken: string;
}

interface AdminAssignmentResult {
  assignment: {
    assignedTo: string | null;
    capacityOverridden: boolean;
  };
}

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

function apiPath(...segments: string[]): string {
  return `/${[API_ENDPOINTS.GLOBAL_PREFIX, ...segments].join('/')}`;
}

function restoreEnvironmentVariable(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}

describe('Support ticket APIs (HTTP + AppModule + MongoDB replica set + Redis)', () => {
  jest.setTimeout(120000);

  let app: INestApplication | undefined;
  let mongodProcess: ChildProcess | undefined;
  let mongoDataDir = '';
  let redisClient: Redis | undefined;
  let appealOtp = '';
  const supervisorAlerts: Array<{ to: string; ticketReference: string }> = [];
  let previousEnvironment: Record<string, string | undefined> = {};

  beforeAll(async () => {
    previousEnvironment = {
      MONGO_URI: process.env.MONGO_URI,
      REDIS_URI: process.env.REDIS_URI,
      JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
      JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
      SUPPORT_APPEAL_TOKEN_SECRET: process.env.SUPPORT_APPEAL_TOKEN_SECRET,
      AWS_REGION: process.env.AWS_REGION,
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
      AWS_S3_BUCKET_NAME: process.env.AWS_S3_BUCKET_NAME,
    };
    process.env.REDIS_URI = REDIS_TEST_URI;
    process.env.JWT_ACCESS_SECRET = 'support-api-e2e-access-secret';
    process.env.JWT_REFRESH_SECRET = 'support-api-e2e-refresh-secret';
    process.env.SUPPORT_APPEAL_TOKEN_SECRET = 'support-api-e2e-appeal-secret';
    process.env.AWS_REGION = 'us-east-1';
    process.env.AWS_ACCESS_KEY_ID = 'e2e-access-key';
    process.env.AWS_SECRET_ACCESS_KEY = 'e2e-secret-key';
    process.env.AWS_S3_BUCKET_NAME = 'merge-support-api-e2e';

    redisClient = new Redis(REDIS_TEST_URI);
    await redisClient.flushdb();

    const port = await getFreePort();
    mongoDataDir = mkdtempSync(join(tmpdir(), 'merge-support-api-e2e-'));
    const mongodBin = process.env.MONGOD_BIN || (existsSync(DEFAULT_MONGOD_BIN) ? DEFAULT_MONGOD_BIN : 'mongod');
    mongodProcess = spawn(
      mongodBin,
      ['--replSet', 'rs0', '--port', String(port), '--dbpath', mongoDataDir, '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: 'ignore' },
    );

    const directUri = `mongodb://127.0.0.1:${port}/merge_e2e_support_api?directConnection=true`;
    const mongooseDriver = await import('mongoose');
    await waitUntil(async () => {
      let connection: Awaited<ReturnType<typeof mongooseDriver.createConnection>> | undefined;
      try {
        connection = await mongooseDriver.createConnection(directUri, { serverSelectionTimeoutMS: 500 }).asPromise();
        const admin = connection.db?.admin();
        if (!admin) return false;
        const hello = await admin.command({ hello: 1 });
        if (!hello.setName || !hello.isWritablePrimary) {
          try {
            await admin.command({
              replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${port}` }] },
            });
          } catch {
            // Replica-set initiation can already be in progress.
          }
          await connection.close();
          return false;
        }
        await connection.close();
        return true;
      } catch {
        if (connection) await connection.close().catch(() => undefined);
        return false;
      }
    }, 20000);

    process.env.MONGO_URI = `mongodb://127.0.0.1:${port}/merge_e2e_support_api?replicaSet=rs0`;

    const fakeEmail: IEmailService = {
      sendSupportSupervisorAlertEmail: jest.fn((to: string, ticketReference: string) => {
        supervisorAlerts.push({ to, ticketReference });
        return Promise.resolve();
      }),
      sendSupportOtpEmail: jest.fn((_to: string, otp: string) => {
        appealOtp = otp;
        return Promise.resolve();
      }),
      sendSupportTicketCreatedEmail: jest.fn().mockResolvedValue(undefined),
      sendSupportTicketReplyEmail: jest.fn().mockResolvedValue(undefined),
      sendSupportTicketResolvedEmail: jest.fn().mockResolvedValue(undefined),
      sendOtpEmail: jest.fn().mockResolvedValue(undefined),
      sendAdminResetOtpEmail: jest.fn().mockResolvedValue(undefined),
      sendAdminInviteEmail: jest.fn().mockResolvedValue(undefined),
      sendBanNotificationEmail: jest.fn().mockResolvedValue(undefined),
      sendSuspensionNotificationEmail: jest.fn().mockResolvedValue(undefined),
    };
    const syntheticClassifier: ITicketClassifierPort = {
      classify: jest.fn().mockResolvedValue(null),
    };
    const userFacade: IUserManagementFacade = {
      suspendUser: jest.fn().mockResolvedValue(undefined),
      unsuspendUser: jest.fn().mockResolvedValue(undefined),
      banUser: jest.fn().mockResolvedValue(undefined),
      unbanUser: jest.fn().mockResolvedValue(undefined),
      getUsers: jest.fn().mockResolvedValue({ data: [], total: 0, page: 1, limit: 10 }),
      getUserById: jest.fn().mockResolvedValue({
        id: TEST_USER_ID,
        email: TEST_USER_EMAIL,
        accountStatus: 'ACTIVE',
        kycCompleted: true,
        suspendedUntil: null,
        statusReason: null,
        createdAt: new Date(),
      }),
    };

    const { AppModule } = await import('../src/app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EMAIL_SERVICE)
      .useValue(fakeEmail)
      .overrideProvider(TICKET_CLASSIFIER_PORT)
      .useValue(syntheticClassifier)
      .overrideProvider(USER_MANAGEMENT_FACADE)
      .useValue(userFacade)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix(API_ENDPOINTS.GLOBAL_PREFIX);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
    jest.restoreAllMocks();
    if (redisClient) {
      await redisClient.flushdb();
      await redisClient.quit();
    }
    if (mongodProcess && mongodProcess.exitCode === null) {
      const exited = new Promise<void>((resolve) => mongodProcess?.once('exit', () => resolve()));
      mongodProcess.kill();
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
    }
    if (mongoDataDir) {
      rmSync(mongoDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    restoreEnvironmentVariable('MONGO_URI', previousEnvironment.MONGO_URI);
    restoreEnvironmentVariable('REDIS_URI', previousEnvironment.REDIS_URI);
    restoreEnvironmentVariable('JWT_ACCESS_SECRET', previousEnvironment.JWT_ACCESS_SECRET);
    restoreEnvironmentVariable('JWT_REFRESH_SECRET', previousEnvironment.JWT_REFRESH_SECRET);
    restoreEnvironmentVariable('SUPPORT_APPEAL_TOKEN_SECRET', previousEnvironment.SUPPORT_APPEAL_TOKEN_SECRET);
    restoreEnvironmentVariable('AWS_REGION', previousEnvironment.AWS_REGION);
    restoreEnvironmentVariable('AWS_ACCESS_KEY_ID', previousEnvironment.AWS_ACCESS_KEY_ID);
    restoreEnvironmentVariable('AWS_SECRET_ACCESS_KEY', previousEnvironment.AWS_SECRET_ACCESS_KEY);
    restoreEnvironmentVariable('AWS_S3_BUCKET_NAME', previousEnvironment.AWS_S3_BUCKET_NAME);
  });

  it('covers authenticated intake, appeal tracking, Admin operations, and replay deduplication over HTTP', async () => {
    if (!app) throw new Error('Nest application was not initialized');
    const httpServer = app.getHttpServer() as Server;

    const s3Send = jest.spyOn(S3Client.prototype, 'send').mockResolvedValue({ $metadata: {} } as never);
    const adminRepository = app.get<IAdminRepository>(ADMIN_REPOSITORY, { strict: false });
    const ticketRepository = app.get<ISupportTicketRepository>(SUPPORT_TICKET_REPOSITORY, { strict: false });
    const messageRepository = app.get<ISupportMessageRepository>(SUPPORT_MESSAGE_REPOSITORY, { strict: false });
    const activityRepository = app.get<ISupportTicketActivityRepository>(SUPPORT_TICKET_ACTIVITY_REPOSITORY, {
      strict: false,
    });
    const tokenService = app.get<ITokenservice>(TOKEN_SERVICE);
    const userSessionService = app.get<IUserSessionService>(USER_SESSION_SERVICE, { strict: false });
    const adminSessionService = app.get<IAdminSessionService>(ADMIN_SESSION_SERVICE, { strict: false });
    const settings = app.get<ISystemSettingsFacade>(SYSTEM_SETTINGS_FACADE, { strict: false });
    const settingsSnapshot = await settings.getSupportPolicy();
    jest.spyOn(settings, 'getSupportPolicy').mockResolvedValue({
      ...settingsSnapshot,
      supportMaxActiveTicketsPerAdmin: 1,
    });

    const adminPermissions = [
      AdminPermission.SUPPORT_VIEW,
      AdminPermission.SUPPORT_ASSIGN,
      AdminPermission.SUPPORT_TRIAGE,
      AdminPermission.SUPPORT_MANAGE,
      AdminPermission.SUPPORT_SAFETY_REVIEW,
      AdminPermission.SUPPORT_OVERRIDE,
    ];
    const admin = await adminRepository.create(
      new AdminAggregate({
        email: new EmailVO('e2e-support-admin@example.com'),
        passwordHash: TEST_ADMIN_PASSWORD_HASH,
        fullName: 'E2E Support Admin',
        role: AdminRole.ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: adminPermissions,
      }),
    );
    const agent = await adminRepository.create(
      new AdminAggregate({
        email: new EmailVO('e2e-support-agent@example.com'),
        passwordHash: TEST_ADMIN_PASSWORD_HASH,
        fullName: 'E2E Support Agent',
        role: AdminRole.ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: [
          AdminPermission.SUPPORT_VIEW,
          AdminPermission.SUPPORT_ASSIGN,
          AdminPermission.SUPPORT_MANAGE,
          AdminPermission.BILLING_VIEW,
        ],
        isAvailableForSupport: true,
      }),
    );
    const adminId = admin.id ?? '';
    const agentId = agent.id ?? '';
    const adminSessionId = await adminSessionService.createSession(adminId, 'support-api-e2e', '127.0.0.1', 3600);
    await adminSessionService.setRbacSnapshot(adminId, {
      status: AdminStatus.ACTIVE,
      role: AdminRole.ADMIN,
      permissions: adminPermissions,
    });
    const adminToken = tokenService.generateAccessToken({
      userId: adminId,
      email: admin.email.getValue(),
      role: AdminRole.ADMIN,
      sessionId: adminSessionId,
    });

    const userSessionId = await userSessionService.createSession(TEST_USER_ID, 'support-api-e2e', '127.0.0.1', 3600);
    const userToken = tokenService.generateAccessToken({
      userId: TEST_USER_ID,
      email: TEST_USER_EMAIL,
      role: 'USER',
      sessionId: userSessionId,
    });
    const userTicketsPath = apiPath(API_ENDPOINTS.SUPPORT.BASE, API_ENDPOINTS.SUPPORT.TICKETS);
    const adminQueuePath = apiPath(API_ENDPOINTS.ADMIN.SUPPORT.BASE, API_ENDPOINTS.ADMIN.SUPPORT.TICKETS);
    const auth = (token: string) => `Bearer ${token}`;
    const pdf = Buffer.from('%PDF-1.7\nsupport evidence\n');

    await request(httpServer)
      .post(userTicketsPath)
      .set('Authorization', auth(userToken))
      .field('subject', 'Missing invoice')
      .field('description', 'I need help finding my invoice.')
      .expect(400);

    const firstResponse = await request(httpServer)
      .post(userTicketsPath)
      .set('Authorization', auth(userToken))
      .set('Idempotency-Key', 'support-api-user-ticket-1')
      .field('subject', 'Missing invoice')
      .field('description', 'I need help finding my invoice.')
      .attach('attachments', pdf, { filename: 'invoice.pdf', contentType: 'application/pdf' })
      .expect(201);
    const firstTicket = (firstResponse.body as ApiEnvelope<SupportTicketDetailResponseDto>).data;

    const duplicateResponse = await request(httpServer)
      .post(userTicketsPath)
      .set('Authorization', auth(userToken))
      .set('Idempotency-Key', 'support-api-user-ticket-1')
      .field('subject', 'Missing invoice')
      .field('description', 'I need help finding my invoice.')
      .attach('attachments', pdf, { filename: 'invoice.pdf', contentType: 'application/pdf' })
      .expect(201);
    expect((duplicateResponse.body as ApiEnvelope<SupportTicketDetailResponseDto>).data.id).toBe(firstTicket.id);

    const invalidSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const invalidHtml = Buffer.from('<html><body>not an attachment</body></html>');
    await request(httpServer)
      .post(userTicketsPath)
      .set('Authorization', auth(userToken))
      .set('Idempotency-Key', 'support-api-invalid-svg')
      .field('subject', 'Invalid SVG')
      .field('description', 'Reject unsupported SVG content.')
      .attach('attachments', invalidSvg, { filename: 'image.svg', contentType: 'image/svg+xml' })
      .expect(400);
    await request(httpServer)
      .post(userTicketsPath)
      .set('Authorization', auth(userToken))
      .set('Idempotency-Key', 'support-api-invalid-html')
      .field('subject', 'Invalid HTML')
      .field('description', 'Reject unsupported HTML content.')
      .attach('attachments', invalidHtml, { filename: 'page.html', contentType: 'text/html' })
      .expect(400);

    const createUserTicket = async (id: number, subject: string, description: string) => {
      const response = await request(httpServer)
        .post(userTicketsPath)
        .set('Authorization', auth(userToken))
        .set('Idempotency-Key', `support-api-user-ticket-${id}`)
        .field('subject', subject)
        .field('description', description)
        .expect(201);
      return (response.body as ApiEnvelope<SupportTicketDetailResponseDto>).data;
    };
    const safetyTicket = await createUserTicket(
      2,
      'Safety threat requiring review',
      'A credible death threat was reported.',
    );
    const triageTicket = await createUserTicket(3, 'Payment question', 'I have a question about a payment.');
    await createUserTicket(4, 'Account question', 'I need help with my account.');
    await createUserTicket(5, 'App question', 'I need help using the app.');

    await request(httpServer)
      .post(userTicketsPath)
      .set('Authorization', auth(userToken))
      .set('Idempotency-Key', 'support-api-user-ticket-6')
      .field('subject', 'One more request')
      .field('description', 'This should exceed the active-ticket limit.')
      .expect(400);

    expect(firstTicket.ticketCode).toMatch(/^MRG-TKT-/);
    expect(safetyTicket.priority).toBe(TicketPriority.P0);
    await waitUntil(async () => {
      const ticket = await ticketRepository.findById(safetyTicket.id);
      return (
        supervisorAlerts.some((alert) => alert.ticketReference === ticket?.ticketCode) &&
        ticket?.priority === TicketPriority.P0
      );
    });

    const userDetailResponse = await request(httpServer)
      .get(`${userTicketsPath}/${firstTicket.id}`)
      .set('Authorization', auth(userToken))
      .expect(200);
    const userMessages = (userDetailResponse.body as ApiEnvelope<{ messages: SupportMessageResponseDto[] }>).data
      .messages;
    const attachmentMessage = userMessages.find((message) => message.attachments.length > 0);
    if (!attachmentMessage) throw new Error('Uploaded attachment message was not returned');
    const supportMessageModel = app.get<Model<SupportMessageDocument>>(getModelToken(SupportMessageSchemaClass.name), {
      strict: false,
    });
    await supportMessageModel
      .updateOne({ ticketId: firstTicket.id }, { $set: { 'attachments.0.scanStatus': AttachmentScanStatus.CLEAN } })
      .exec();
    const presignPath = apiPath(
      API_ENDPOINTS.SUPPORT.BASE,
      API_ENDPOINTS.SUPPORT.ATTACHMENT_PRESIGN.replace(':id', firstTicket.id)
        .replace(':messageId', attachmentMessage.id)
        .replace(':attachmentIndex', '0'),
    );
    const presignResponse = await request(httpServer)
      .get(presignPath)
      .set('Authorization', auth(userToken))
      .expect(200);
    const presignedUrl = new URL((presignResponse.body as ApiEnvelope<{ url: string }>).data.url);
    expect(presignedUrl.searchParams.get('response-content-disposition')).toContain('attachment');

    const appealEmail = 'appeal-user-e2e@example.com';
    const appealBasePath = apiPath(API_ENDPOINTS.SUPPORT_APPEALS.BASE);
    await request(httpServer)
      .post(`${appealBasePath}/${API_ENDPOINTS.SUPPORT_APPEALS.OTP_REQUEST}`)
      .send({ email: appealEmail })
      .expect(200);
    expect(appealOtp).toMatch(/^\d{6}$/);
    const verifyResponse = await request(httpServer)
      .post(`${appealBasePath}/${API_ENDPOINTS.SUPPORT_APPEALS.OTP_VERIFY}`)
      .send({ email: appealEmail, otp: appealOtp })
      .expect(200);
    const appealToken = (verifyResponse.body as ApiEnvelope<AppealOtpResult>).data.appealToken;
    if (!appealToken) throw new Error('OTP verification did not return an appeal token');

    const appealCreateResponse = await request(httpServer)
      .post(`${appealBasePath}/${API_ENDPOINTS.SUPPORT_APPEALS.TICKETS}`)
      .set('Idempotency-Key', 'support-api-appeal-ticket-1')
      .send({
        appealToken,
        subject: 'Account decision appeal',
        description: 'Please review the account decision.',
      })
      .expect(201);
    const appealTicket = (appealCreateResponse.body as ApiEnvelope<AppealTicketResult>).data;
    const appealDetailPath = `${appealBasePath}/${API_ENDPOINTS.SUPPORT_APPEALS.TICKET_BY_CODE.replace(
      ':ticketCode',
      appealTicket.ticket.ticketCode,
    )}`;
    await request(httpServer).get(appealDetailPath).set('X-Appeal-Token', appealTicket.trackingToken).expect(200);

    await request(httpServer).get(adminQueuePath).set('Authorization', auth(adminToken)).expect(200);
    await request(httpServer)
      .post(
        apiPath(
          API_ENDPOINTS.ADMIN.SUPPORT.BASE,
          API_ENDPOINTS.ADMIN.SUPPORT.TICKET_TRIAGE.replace(':id', triageTicket.id),
        ),
      )
      .set('Authorization', auth(adminToken))
      .send({ topic: SupportTopic.BILLING_PAYMENT_FAILED, priority: TicketPriority.P2 })
      .expect(200);

    const replyResponse = await request(httpServer)
      .post(
        apiPath(
          API_ENDPOINTS.ADMIN.SUPPORT.BASE,
          API_ENDPOINTS.ADMIN.SUPPORT.TICKET_MESSAGES.replace(':id', triageTicket.id),
        ),
      )
      .set('Authorization', auth(adminToken))
      .send({ body: 'We are reviewing your payment question.', visibility: SupportMessageVisibility.PUBLIC })
      .expect(201);
    expect((replyResponse.body as ApiEnvelope<SupportMessageResponseDto>).data.senderDisplayAlias).toBe(
      'MERGE Support',
    );

    await request(httpServer)
      .post(
        apiPath(
          API_ENDPOINTS.ADMIN.SUPPORT.BASE,
          API_ENDPOINTS.ADMIN.SUPPORT.TICKET_TRIAGE.replace(':id', firstTicket.id),
        ),
      )
      .set('Authorization', auth(adminToken))
      .send({ topic: SupportTopic.BILLING_PAYMENT_FAILED, priority: TicketPriority.P2 })
      .expect(200);

    const assignmentResponse = await request(httpServer)
      .post(
        apiPath(
          API_ENDPOINTS.ADMIN.SUPPORT.BASE,
          API_ENDPOINTS.ADMIN.SUPPORT.TICKET_ASSIGN.replace(':id', firstTicket.id),
        ),
      )
      .set('Authorization', auth(adminToken))
      .send({
        assigneeId: agentId,
        capacityOverridden: true,
        reason: 'E2E test capacity override',
      })
      .expect(200);
    const assignment = (assignmentResponse.body as ApiEnvelope<AdminAssignmentResult>).data.assignment;
    expect(assignment.assignedTo).toBe(agentId);
    expect(assignment.capacityOverridden).toBe(true);

    const assignedActivities = await activityRepository.findByTicketId(firstTicket.id);
    const assignmentActivity = assignedActivities.find(
      (activity) =>
        activity.activityType === SupportActivityType.CAPACITY_OVERRIDDEN ||
        activity.activityType === SupportActivityType.TICKET_ASSIGNED,
    );
    if (!assignmentActivity?.id) throw new Error('Manual assignment activity was not persisted');

    const replayPath = apiPath(
      API_ENDPOINTS.ADMIN.SUPPORT.BASE,
      API_ENDPOINTS.ADMIN.SUPPORT.REPLAY_ASSIGNMENT_AUDIT.replace(':activityId', assignmentActivity.id),
    );
    await request(httpServer).post(replayPath).set('Authorization', auth(adminToken)).expect(200);
    await request(httpServer).post(replayPath).set('Authorization', auth(adminToken)).expect(200);

    const auditModel = app.get<Model<AdminAuditLogDocument>>(getModelToken(AdminAuditLogSchemaClass.name), {
      strict: false,
    });
    await waitUntil(async () => {
      const [assignmentCount, userIntakeCount, appealIntakeCount] = await Promise.all([
        auditModel.countDocuments({ supportActivityId: assignmentActivity.id }),
        auditModel.countDocuments({
          resourceType: AdminAuditResourceType.SUPPORT_TICKET,
          resourceId: firstTicket.id,
          action: AdminAuditAction.SUPPORT_TICKET_CREATED,
        }),
        auditModel.countDocuments({
          resourceType: AdminAuditResourceType.SUPPORT_TICKET,
          resourceId: appealTicket.ticket.id,
          action: AdminAuditAction.SUPPORT_TICKET_CREATED,
        }),
      ]);
      return assignmentCount === 1 && userIntakeCount === 1 && appealIntakeCount === 1;
    });
    expect(await auditModel.countDocuments({ supportActivityId: assignmentActivity.id })).toBe(1);
    expect(
      await auditModel.countDocuments({
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        resourceId: firstTicket.id,
        action: AdminAuditAction.SUPPORT_TICKET_CREATED,
      }),
    ).toBe(1);
    expect(
      await auditModel.countDocuments({
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        resourceId: appealTicket.ticket.id,
        action: AdminAuditAction.SUPPORT_TICKET_CREATED,
      }),
    ).toBe(1);
    expect(
      await auditModel.countDocuments({
        resourceType: AdminAuditResourceType.SUPPORT_TICKET_ACTIVITY,
        resourceId: assignmentActivity.id,
        action: AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
      }),
    ).toBe(2);

    await adminSessionService.setRbacSnapshot(adminId, {
      status: AdminStatus.ACTIVE,
      role: AdminRole.ADMIN,
      permissions: [],
    });
    await request(httpServer).get(adminQueuePath).set('Authorization', auth(adminToken)).expect(403);

    expect(s3Send).toHaveBeenCalled();
    expect(await messageRepository.findByTicketId(triageTicket.id, true)).toHaveLength(2);
  });
});
