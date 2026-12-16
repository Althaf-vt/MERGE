import { ChildProcess, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { Server } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import Redis from 'ioredis';
import { Model, Types } from 'mongoose';
import request from 'supertest';
import { AdminAuditLogResponseDto } from '../src/modules/admin/application/dtos/admin-audit-log.dto';
import { AdminAggregate } from '../src/modules/admin/domain/entities/admin.entity';
import { AdminAuditAction, AdminAuditResourceType } from '../src/modules/admin/domain/enums/admin-audit.enums';
import { AdminStatus } from '../src/modules/admin/domain/enums/admin.enums';
import { ADMIN_REPOSITORY, IAdminRepository } from '../src/modules/admin/domain/interfaces/admin-repository.interface';
import {
  ADMIN_SESSION_SERVICE,
  IAdminSessionService,
} from '../src/modules/admin/domain/interfaces/admin-session.interface';
import {
  AdminAuditLogDocument,
  AdminAuditLogSchemaClass,
} from '../src/modules/admin/infrastructure/persistence/admin-audit-log.schema';
import {
  ITicketClassifierPort,
  TICKET_CLASSIFIER_PORT,
} from '../src/modules/support/application/interfaces/ticket-classifier-port.interface';
import { SupportTicketDetailResponseDto } from '../src/modules/support/application/dtos/support-ticket-response.dto';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../src/modules/users/application/interfaces/user-management-facade.interface';
import { AdminPermission, AdminRole } from '../src/shared/domain/enums/admin-rbac.enums';
import { EMAIL_SERVICE, IEmailService } from '../src/shared/domain/interfaces/email-service.interface';
import { ITokenservice, TOKEN_SERVICE } from '../src/shared/domain/interfaces/token-service.interface';
import { IUserSessionService, USER_SESSION_SERVICE } from '../src/shared/domain/interfaces/user-session.interface';
import { EmailVO } from '../src/shared/domain/value-objects/email.vo';
import { API_ENDPOINTS } from '../src/shared/presentation/constants/api-endpoints.constant';
import { DomainExceptionFilter } from '../src/shared/presentation/filters/domain-exception.filter';

const DEFAULT_MONGOD_BIN = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const REDIS_TEST_URI = 'redis://127.0.0.1:6379/13';
const TEST_ADMIN_PASSWORD_HASH = '$2b$10$e2eDummyPasswordHashForTestingOnly1234567890123456';
const TEST_USER_ID = '507f1f77bcf86cd799439021';
const TEST_USER_EMAIL = 'audit-e2e-user@example.com';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

type AuditRowDto = Omit<AdminAuditLogResponseDto, 'createdAt'> & {
  createdAt: string;
};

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

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}

describe('Admin Audit Logs API (HTTP + AppModule + MongoDB replica set + Redis)', () => {
  jest.setTimeout(120000);

  let app: INestApplication | undefined;
  let mongodProcess: ChildProcess | undefined;
  let mongoDataDir = '';
  let redisClient: Redis | undefined;
  let previousEnv: Record<string, string | undefined> = {};

  let auditLogsPath = '';
  let viewerToken = '';
  let deniedToken = '';
  let superAdminToken = '';
  let revocableToken = '';
  let revocableAdminId = '';
  let viewerAdminId = '';
  let userToken = '';
  let adminSessionService: IAdminSessionService;
  let auditModel: Model<AdminAuditLogDocument>;

  beforeAll(async () => {
    previousEnv = {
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
    process.env.JWT_ACCESS_SECRET = 'admin-audit-e2e-access-secret';
    process.env.JWT_REFRESH_SECRET = 'admin-audit-e2e-refresh-secret';
    process.env.SUPPORT_APPEAL_TOKEN_SECRET = 'admin-audit-e2e-appeal-secret';
    process.env.AWS_REGION = 'us-east-1';
    process.env.AWS_ACCESS_KEY_ID = 'e2e-access-key';
    process.env.AWS_SECRET_ACCESS_KEY = 'e2e-secret-key';
    process.env.AWS_S3_BUCKET_NAME = 'merge-audit-e2e';

    redisClient = new Redis(REDIS_TEST_URI);
    await redisClient.flushdb();

    const port = await getFreePort();
    mongoDataDir = mkdtempSync(join(tmpdir(), 'merge-admin-audit-e2e-'));
    const mongodBin = process.env.MONGOD_BIN || (existsSync(DEFAULT_MONGOD_BIN) ? DEFAULT_MONGOD_BIN : 'mongod');
    mongodProcess = spawn(
      mongodBin,
      ['--replSet', 'rs0', '--port', String(port), '--dbpath', mongoDataDir, '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: 'ignore' },
    );

    const directUri = `mongodb://127.0.0.1:${port}/merge_e2e_admin_audit?directConnection=true`;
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

    process.env.MONGO_URI = `mongodb://127.0.0.1:${port}/merge_e2e_admin_audit?replicaSet=rs0`;

    const fakeEmail: IEmailService = {
      sendSupportSupervisorAlertEmail: jest.fn().mockResolvedValue(undefined),
      sendSupportOtpEmail: jest.fn().mockResolvedValue(undefined),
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

    auditLogsPath = apiPath(API_ENDPOINTS.ADMIN.AUDIT_LOGS.BASE);
    const adminRepository = app.get<IAdminRepository>(ADMIN_REPOSITORY);
    adminSessionService = app.get<IAdminSessionService>(ADMIN_SESSION_SERVICE);
    const userSessionService = app.get<IUserSessionService>(USER_SESSION_SERVICE);
    const tokenService = app.get<ITokenservice>(TOKEN_SERVICE);
    auditModel = app.get<Model<AdminAuditLogDocument>>(getModelToken(AdminAuditLogSchemaClass.name), {
      strict: false,
    });

    const createAdmin = async (
      email: string,
      name: string,
      role: AdminRole,
      permissions: AdminPermission[],
    ): Promise<{ id: string; token: string }> => {
      const admin = await adminRepository.create(
        new AdminAggregate({
          email: new EmailVO(email),
          fullName: name,
          passwordHash: TEST_ADMIN_PASSWORD_HASH,
          role,
          permissions,
          status: AdminStatus.ACTIVE,
        }),
      );
      const id = admin.id ?? '';
      const sessionId = await adminSessionService.createSession(id, 'audit-e2e', '127.0.0.1', 3600);
      await adminSessionService.setRbacSnapshot(id, {
        status: AdminStatus.ACTIVE,
        role,
        permissions,
      });
      const token = tokenService.generateAccessToken({
        userId: id,
        email: admin.email.getValue(),
        role,
        sessionId,
      });
      return { id, token };
    };

    const viewer = await createAdmin('viewer@example.com', 'Audit Viewer', AdminRole.ADMIN, [
      AdminPermission.AUDIT_LOGS_VIEW,
    ]);
    viewerAdminId = viewer.id;
    viewerToken = viewer.token;

    const denied = await createAdmin('denied@example.com', 'Support Only', AdminRole.ADMIN, [
      AdminPermission.SUPPORT_VIEW,
    ]);
    deniedToken = denied.token;

    const superAdmin = await createAdmin('super@example.com', 'Super Admin', AdminRole.SUPER_ADMIN, []);
    superAdminToken = superAdmin.token;

    const revocable = await createAdmin('revocable@example.com', 'Revocable Admin', AdminRole.ADMIN, [
      AdminPermission.AUDIT_LOGS_VIEW,
    ]);
    revocableAdminId = revocable.id;
    revocableToken = revocable.token;

    const userSessionId = await userSessionService.createSession(TEST_USER_ID, 'audit-e2e', '127.0.0.1', 3600);
    userToken = tokenService.generateAccessToken({
      userId: TEST_USER_ID,
      email: TEST_USER_EMAIL,
      role: 'USER',
      sessionId: userSessionId,
    });

    const sameTimestamp = new Date('2026-12-10T10:00:00.000Z');
    await auditModel.insertMany([
      {
        _id: new Types.ObjectId('675800000000000000000001'),
        adminId: viewerAdminId,
        adminEmail: null,
        adminName: null,
        action: AdminAuditAction.SCENARIO_CREATED,
        resourceType: AdminAuditResourceType.SCENARIO,
        resourceId: 'scenario-legacy-1',
        details: null,
        ipAddress: null,
        userAgent: null,
        createdAt: new Date('2026-12-09T09:00:00.000Z'),
      },
      {
        _id: new Types.ObjectId('675800000000000000000002'),
        adminId: viewerAdminId,
        adminEmail: 'viewer@example.com',
        adminName: 'Audit Viewer',
        action: AdminAuditAction.REPORT_SANCTIONED,
        resourceType: AdminAuditResourceType.REPORT,
        resourceId: 'report-sanction-1',
        details: {
          resolution: 'SUSPEND',
          sanction: 'SUSPEND',
          bulkClosedReportIds: ['report-2', 'report-3'],
          bulkClosedCount: 2,
          reporterId: 'secret-reporter-id',
          evidenceKeys: ['private/key.jpg'],
          signedUrl: 'https://s3.example.com/signed',
          notes: 'Internal moderator note',
          privateChat: 'Sensitive message',
        },
        ipAddress: '10.0.0.1',
        userAgent: 'E2E-Agent/1.0',
        createdAt: sameTimestamp,
      },
      {
        _id: new Types.ObjectId('675800000000000000000003'),
        adminId: 'admin-other-1',
        adminEmail: 'other@example.com',
        adminName: 'Other Admin',
        action: AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED,
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        resourceId: 'ticket-reply-1',
        details: {
          visibility: 'PUBLIC',
          body: 'Private reply body must not leak',
          internalNote: 'Secret internal note',
          requesterEmail: 'requester@example.com',
          otp: '123456',
        },
        createdAt: sameTimestamp,
      },
      {
        _id: new Types.ObjectId('675800000000000000000004'),
        adminId: 'system',
        adminEmail: null,
        adminName: 'System',
        action: 'FUTURE_ROLLING_ACTION',
        resourceType: AdminAuditResourceType.SYSTEM,
        resourceId: 'rolling-res-1',
        details: { arbitrarySensitiveField: 'should-be-omitted' },
        createdAt: new Date('2026-12-11T12:00:00.000Z'),
      },
    ]);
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
    restoreEnv('MONGO_URI', previousEnv.MONGO_URI);
    restoreEnv('REDIS_URI', previousEnv.REDIS_URI);
    restoreEnv('JWT_ACCESS_SECRET', previousEnv.JWT_ACCESS_SECRET);
    restoreEnv('JWT_REFRESH_SECRET', previousEnv.JWT_REFRESH_SECRET);
    restoreEnv('SUPPORT_APPEAL_TOKEN_SECRET', previousEnv.SUPPORT_APPEAL_TOKEN_SECRET);
    restoreEnv('AWS_REGION', previousEnv.AWS_REGION);
    restoreEnv('AWS_ACCESS_KEY_ID', previousEnv.AWS_ACCESS_KEY_ID);
    restoreEnv('AWS_SECRET_ACCESS_KEY', previousEnv.AWS_SECRET_ACCESS_KEY);
    restoreEnv('AWS_S3_BUCKET_NAME', previousEnv.AWS_S3_BUCKET_NAME);
  });

  it('enforces access control, permission revocation, and Super Admin bypass', async () => {
    if (!app) throw new Error('Nest application was not initialized');
    const httpServer = app.getHttpServer() as Server;

    await request(httpServer).get(auditLogsPath).expect(401);
    await request(httpServer).get(auditLogsPath).set('Authorization', `Bearer ${deniedToken}`).expect(403);
    await request(httpServer).get(auditLogsPath).set('Authorization', `Bearer ${viewerToken}`).expect(200);
    await request(httpServer).get(auditLogsPath).set('Authorization', `Bearer ${superAdminToken}`).expect(200);

    await adminSessionService.setRbacSnapshot(revocableAdminId, {
      status: AdminStatus.ACTIVE,
      role: AdminRole.ADMIN,
      permissions: [],
    });
    await request(httpServer).get(auditLogsPath).set('Authorization', `Bearer ${revocableToken}`).expect(403);
  });

  it('sanitizes sensitive details, tolerates legacy/unknown rows, and sorts deterministically', async () => {
    if (!app) throw new Error('Nest application was not initialized');
    const httpServer = app.getHttpServer() as Server;

    const response = await request(httpServer)
      .get(auditLogsPath)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(200);

    const body = response.body as ApiEnvelope<AuditRowDto[]>;
    expect(body.meta?.total).toBeGreaterThanOrEqual(4);

    const rows = body.data;
    const unknownRow = rows.find((r) => r.resourceId === 'rolling-res-1');
    expect(unknownRow?.details).toBeNull();

    const reportRow = rows.find((r) => r.resourceId === 'report-sanction-1');
    expect(reportRow?.details).toEqual({
      resolution: 'SUSPEND',
      sanction: 'SUSPEND',
      bulkClosedReportIds: ['report-2', 'report-3'],
      bulkClosedCount: 2,
    });
    expect(JSON.stringify(reportRow?.details)).not.toMatch(
      /secret-reporter-id|signedUrl|Internal moderator note|privateChat/,
    );

    const supportRow = rows.find((r) => r.resourceId === 'ticket-reply-1');
    expect(supportRow?.details).toEqual({ visibility: 'PUBLIC' });
    expect(JSON.stringify(supportRow?.details)).not.toMatch(
      /Private reply body|Secret internal note|requester@example\.com|123456/,
    );

    const legacyRow = rows.find((r) => r.resourceId === 'scenario-legacy-1');
    expect(legacyRow?.adminEmail).toBeNull();
    expect(legacyRow?.details).toBeNull();

    const idxReply = rows.findIndex((r) => r.resourceId === 'ticket-reply-1');
    const idxReport = rows.findIndex((r) => r.resourceId === 'report-sanction-1');
    expect(idxReply).toBeLessThan(idxReport);
  });

  it.each([
    {
      label: 'blank filters ignored',
      query: { resourceType: '', action: '  ', resourceId: '', startDate: '' },
      status: 200,
      minRows: 4,
    },
    { label: 'resourceType filter', query: { resourceType: AdminAuditResourceType.REPORT }, status: 200, minRows: 1 },
    {
      label: 'combined filters',
      query: { resourceType: AdminAuditResourceType.REPORT, adminId: 'viewer' },
      status: 200,
      minRows: 0,
    },
    {
      label: 'inclusive date bounds',
      query: { startDate: '2026-12-10T10:00:00.000Z', endDate: '2026-12-10T10:00:00.000Z' },
      status: 200,
      minRows: 2,
    },
    { label: 'out-of-range page', query: { page: '99', limit: '1' }, status: 200, minRows: 0 },
    { label: 'page=0 rejected', query: { page: '0' }, status: 400 },
    { label: 'fractional page rejected', query: { page: '1.5' }, status: 400 },
    { label: 'limit>100 rejected', query: { limit: '101' }, status: 400 },
    { label: 'malformed enum rejected', query: { resourceType: 'INVALID_ENUM' }, status: 400 },
    {
      label: 'reversed date range rejected',
      query: { startDate: '2026-12-12T00:00:00.000Z', endDate: '2026-12-10T00:00:00.000Z' },
      status: 400,
    },
  ])('validates query and paging: $label', async ({ query, status, minRows }) => {
    if (!app) throw new Error('Nest application was not initialized');
    const httpServer = app.getHttpServer() as Server;

    const response = await request(httpServer)
      .get(auditLogsPath)
      .query(query)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(status);

    if (status === 200 && minRows !== undefined) {
      const body = response.body as ApiEnvelope<AuditRowDto[]>;
      expect(body.data.length).toBeGreaterThanOrEqual(minRows);
    }
  });

  it('reads committed support intake audit logs created via HTTP', async () => {
    if (!app) throw new Error('Nest application was not initialized');
    const httpServer = app.getHttpServer() as Server;

    const createResponse = await request(httpServer)
      .post(apiPath(API_ENDPOINTS.SUPPORT.BASE, API_ENDPOINTS.SUPPORT.TICKETS))
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', 'audit-e2e-support-intake-1')
      .field('subject', 'Audit intake check')
      .field('description', 'Verify support intake audit projection.')
      .expect(201);

    const createdTicket = (createResponse.body as ApiEnvelope<SupportTicketDetailResponseDto>).data;

    await waitUntil(async () => {
      const count = await auditModel.countDocuments({
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        resourceId: createdTicket.id,
        action: AdminAuditAction.SUPPORT_TICKET_CREATED,
      });
      return count === 1;
    });

    const auditResponse = await request(httpServer)
      .get(auditLogsPath)
      .query({
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        action: AdminAuditAction.SUPPORT_TICKET_CREATED,
        resourceId: createdTicket.id,
      })
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(200);

    const rows = (auditResponse.body as ApiEnvelope<AuditRowDto[]>).data;
    expect(rows).toHaveLength(1);
    expect(rows[0].details).toEqual({ channel: 'AUTHENTICATED_USER' });
    expect(JSON.stringify(rows[0])).not.toContain(TEST_USER_EMAIL);
  });
});
