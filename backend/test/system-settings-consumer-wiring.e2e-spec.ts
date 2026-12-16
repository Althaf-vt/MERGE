import { HttpStatus, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import cookieParser from 'cookie-parser';
import type { Server } from 'node:http';
import request from 'supertest';
import { SYSTEM_SETTINGS_CACHE_SERVICE } from '../src/modules/system-settings/application/interfaces/system-settings-cache.interface';
import { SYSTEM_SETTINGS_FACADE } from '../src/modules/system-settings/application/interfaces/system-settings-facade.interface';
import {
  GET_PUBLIC_SETTINGS_USE_CASE,
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  UPDATE_GENERAL_SETTINGS_USE_CASE,
  UPDATE_MONETIZATION_SETTINGS_USE_CASE,
} from '../src/modules/system-settings/application/interfaces/system-settings.use-cases.interface';
import { BaseVersionedSettingsDto } from '../src/modules/system-settings/application/dtos/system-settings-base.dto';
import { SystemSettingsFacade } from '../src/modules/system-settings/application/services/system-settings.facade';
import { GetPublicSettingsUseCase } from '../src/modules/system-settings/application/use-cases/get-public-settings.use-case';
import { GetSystemSettingsSnapshotUseCase } from '../src/modules/system-settings/application/use-cases/get-system-settings-snapshot.use-case';
import { UpdateGeneralSettingsUseCase } from '../src/modules/system-settings/application/use-cases/update-general-settings.use-case';
import { UpdateMonetizationSettingsUseCase } from '../src/modules/system-settings/application/use-cases/update-monetization-settings.use-case';
import { SystemSettingsAggregate } from '../src/modules/system-settings/domain/entities/system-settings.entity';
import { SettingsSection } from '../src/modules/system-settings/domain/enums/system-settings.enums';
import {
  type ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
  type SystemSettingsSectionUpdatePayload,
} from '../src/modules/system-settings/domain/interfaces/system-settings-repository.interface';
import { SystemSettingsCacheService } from '../src/modules/system-settings/infrastructure/services/system-settings-cache.service';
import { PublicSettingsController } from '../src/modules/system-settings/presentation/controllers/public-settings.controller';
import { MaintenanceModeGuard } from '../src/modules/system-settings/presentation/guards/maintenance-mode.guard';
import { LOGIN_USER_USE_CASE } from '../src/modules/users/application/interfaces/login-user.use-case.interface';
import { LOGOUT_USE_CASE } from '../src/modules/users/application/interfaces/logout.use-case.interface';
import {
  type IRefreshTokenUseCase,
  REFRESH_TOKEN_USE_CASE,
} from '../src/modules/users/application/interfaces/refresh-token.use-case.interface';
import { AuthController } from '../src/modules/users/presentation/controllers/auth.controller';
import { ErrorCode } from '../src/shared/domain/enums/error-code.enum';
import { DomainException } from '../src/shared/domain/exceptions/domain.exception';
import { API_ENDPOINTS } from '../src/shared/presentation/constants/api-endpoints.constant';
import { DomainExceptionFilter } from '../src/shared/presentation/filters/domain-exception.filter';
import { COOKIE_NAMES } from '../src/shared/presentation/utils/cookie.util';

const { AUTH, GLOBAL_PREFIX, SETTINGS } = API_ENDPOINTS;
const publicSettingsPath = `/${GLOBAL_PREFIX}/${SETTINGS.BASE}/${SETTINGS.PUBLIC}`;
const authPath = (endpoint: string): string => `/${GLOBAL_PREFIX}/${AUTH.BASE}/${endpoint}`;

describe('SystemSettings consumer wiring (e2e)', () => {
  let app: INestApplication;
  let server: Server;
  let currentAggregate: SystemSettingsAggregate;
  let updateGeneralUseCase: UpdateGeneralSettingsUseCase;
  let updateMonetizationUseCase: UpdateMonetizationSettingsUseCase;
  let cacheService: SystemSettingsCacheService;

  const loginExecute = jest.fn();
  const logoutExecute = jest.fn<Promise<void>, [string?]>().mockResolvedValue(undefined);
  const refreshExecute = jest
    .fn<ReturnType<IRefreshTokenUseCase['execute']>, Parameters<IRefreshTokenUseCase['execute']>>()
    .mockRejectedValue(new DomainException(ErrorCode.TOKEN_INVALID, 'Invalid refresh token'));

  const inMemoryRepo: ISystemSettingsRepository = {
    findOrCreateDefault: async () => currentAggregate,
    updateSectionWithRevisionCheck: (
      expectedRevision,
      nextVersion,
      payload: SystemSettingsSectionUpdatePayload,
      adminId,
    ) => {
      if (currentAggregate.revision !== expectedRevision) {
        return Promise.reject(new DomainException(ErrorCode.CONFLICT, 'Version conflict'));
      }
      const snap = currentAggregate.toSnapshot();
      const next = SystemSettingsAggregate.restore({
        ...snap,
        revision: snap.revision + 1,
        version: nextVersion,
        lastUpdatedByAdminId: adminId,
        lastUpdatedSection: payload.section,
        updatedAt: new Date(),
        ...(payload.section === SettingsSection.GENERAL ? { general: payload.data } : {}),
        ...(payload.section === SettingsSection.MONETIZATION ? { monetization: payload.data } : {}),
      });
      currentAggregate = next;
      return Promise.resolve(currentAggregate);
    },
  };

  beforeAll(async () => {
    currentAggregate = SystemSettingsAggregate.createDefault();
    const moduleRef = await Test.createTestingModule({
      controllers: [PublicSettingsController, AuthController],
      providers: [
        { provide: APP_GUARD, useClass: MaintenanceModeGuard },
        { provide: SYSTEM_SETTINGS_REPOSITORY, useValue: inMemoryRepo },
        { provide: SYSTEM_SETTINGS_CACHE_SERVICE, useClass: SystemSettingsCacheService },
        { provide: GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE, useClass: GetSystemSettingsSnapshotUseCase },
        { provide: GET_PUBLIC_SETTINGS_USE_CASE, useClass: GetPublicSettingsUseCase },
        { provide: UPDATE_GENERAL_SETTINGS_USE_CASE, useClass: UpdateGeneralSettingsUseCase },
        { provide: UPDATE_MONETIZATION_SETTINGS_USE_CASE, useClass: UpdateMonetizationSettingsUseCase },
        { provide: SYSTEM_SETTINGS_FACADE, useClass: SystemSettingsFacade },
        { provide: LOGIN_USER_USE_CASE, useValue: { execute: loginExecute } },
        { provide: LOGOUT_USE_CASE, useValue: { execute: logoutExecute } },
        { provide: REFRESH_TOKEN_USE_CASE, useValue: { execute: refreshExecute } },
      ],
    })
      .useMocker(() => ({}))
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix(GLOBAL_PREFIX);
    app.use(cookieParser());
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();

    server = app.getHttpServer() as Server;
    cacheService = moduleRef.get<SystemSettingsCacheService>(SYSTEM_SETTINGS_CACHE_SERVICE);
    updateGeneralUseCase = moduleRef.get<UpdateGeneralSettingsUseCase>(UPDATE_GENERAL_SETTINGS_USE_CASE);
    updateMonetizationUseCase = moduleRef.get<UpdateMonetizationSettingsUseCase>(UPDATE_MONETIZATION_SETTINGS_USE_CASE);
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    currentAggregate = SystemSettingsAggregate.createDefault();
    cacheService.invalidate();
  });

  it('serves live public settings and reflects invalidated monetization updates', async () => {
    const initial = await request(server).get(publicSettingsPath).expect(HttpStatus.OK);
    expect(initial.body.success).toBe(true);
    expect(initial.body.data).toMatchObject({
      platformName: 'MERGE',
      maintenanceMode: false,
      allowRegistrations: true,
      subscriptionsEnabled: true,
      priorityCreditsEnabled: true,
      priorityIntroCreditCost: 1,
    });

    await updateMonetizationUseCase.execute(
      {
        ...currentAggregate.monetization,
        expectedVersion: currentAggregate.revision,
        allowSubscriptionPurchases: false,
        priorityIntroCreditCost: 3,
      },
      'admin-e2e-1',
    );

    const updated = await request(server).get(publicSettingsPath).expect(HttpStatus.OK);
    expect(updated.body.data).toMatchObject({
      allowSubscriptionPurchases: false,
      priorityIntroCreditCost: 3,
    });
  });

  it('allows public settings and auth refresh/logout to bypass MaintenanceModeGuard while blocking login', async () => {
    await updateGeneralUseCase.execute(
      {
        ...currentAggregate.general,
        expectedVersion: currentAggregate.revision,
        maintenanceMode: true,
        maintenanceMessage: 'Scheduled upgrade in progress',
      },
      'admin-e2e-1',
    );

    const publicRes = await request(server).get(publicSettingsPath).expect(HttpStatus.OK);
    expect(publicRes.body.data).toMatchObject({
      maintenanceMode: true,
      maintenanceMessage: 'Scheduled upgrade in progress',
    });

    const cookie = `${COOKIE_NAMES.USER_REFRESH_TOKEN}=e2e-refresh-token`;
    await request(server).post(authPath(AUTH.REFRESH)).set('Cookie', cookie).expect(HttpStatus.UNAUTHORIZED);
    expect(refreshExecute).toHaveBeenCalledWith({ refreshToken: 'e2e-refresh-token' });

    await request(server).post(authPath(AUTH.LOGOUT)).set('Cookie', cookie).expect(HttpStatus.OK);
    expect(logoutExecute).toHaveBeenCalledWith('e2e-refresh-token');

    const blockedLogin = await request(server)
      .post(authPath(AUTH.LOGIN))
      .send({ email: 'user@example.com', password: 'Password1!' })
      .expect(HttpStatus.SERVICE_UNAVAILABLE);
    expect(blockedLogin.body).toMatchObject({
      success: false,
      error: { code: ErrorCode.SERVICE_UNAVAILABLE, message: 'Scheduled upgrade in progress' },
    });
    expect(loginExecute).not.toHaveBeenCalled();
  });

  it('seeds default revision and SemVer and discards legacy cached snapshot shapes', async () => {
    expect(currentAggregate.revision).toBe(1);
    expect(currentAggregate.version).toBe('1.0.0');

    const redisClient = (cacheService as unknown as { _redis: { get: jest.Mock; del: jest.Mock } })._redis;
    redisClient.get = jest
      .fn<Promise<string | null>, [string]>()
      .mockResolvedValueOnce(JSON.stringify({ version: 2, general: currentAggregate.general }));
    redisClient.del = jest.fn<Promise<number>, [string]>().mockResolvedValue(1);

    const cached = await cacheService.getSnapshot();
    expect(cached).toBeNull();
    expect(redisClient.del).toHaveBeenCalledTimes(1);
  });

  it('invalidates cache before publishing the bumped SemVer and rejects stale revisions', async () => {
    const invalidateSpy = jest.spyOn(cacheService, 'invalidate');
    const setSnapshotSpy = jest.spyOn(cacheService, 'setSnapshot');

    const updated = await updateGeneralUseCase.execute(
      {
        ...currentAggregate.general,
        expectedVersion: 1,
        platformName: 'MERGE Next',
      },
      'admin-e2e-2',
    );

    expect(updated.version).toBe(2);
    expect(currentAggregate.revision).toBe(2);
    expect(currentAggregate.version).toBe('1.0.1');
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(setSnapshotSpy).toHaveBeenCalledTimes(1);

    await expect(
      updateGeneralUseCase.execute(
        {
          ...currentAggregate.general,
          expectedVersion: 1,
          platformName: 'MERGE Stale',
        },
        'admin-e2e-2',
      ),
    ).rejects.toThrow(DomainException);
  });

  it('validates expectedRevision and legacy expectedVersion tokens at DTO boundary', async () => {
    const missing = plainToInstance(BaseVersionedSettingsDto, {});
    expect((await validate(missing)).length).toBeGreaterThan(0);

    const invalidRevision = plainToInstance(BaseVersionedSettingsDto, { expectedRevision: 0 });
    expect((await validate(invalidRevision)).length).toBeGreaterThan(0);

    const invalidLegacy = plainToInstance(BaseVersionedSettingsDto, { expectedVersion: 1.5 });
    expect((await validate(invalidLegacy)).length).toBeGreaterThan(0);

    const mismatch = plainToInstance(BaseVersionedSettingsDto, { expectedRevision: 2, expectedVersion: 1 });
    expect((await validate(mismatch)).length).toBeGreaterThan(0);
    expect(() => BaseVersionedSettingsDto.resolveExpectedRevision(mismatch)).toThrow(DomainException);

    const matching = plainToInstance(BaseVersionedSettingsDto, { expectedRevision: 2, expectedVersion: 2 });
    expect(await validate(matching)).toHaveLength(0);
    expect(BaseVersionedSettingsDto.resolveExpectedRevision(matching)).toBe(2);

    const revisionOnly = plainToInstance(BaseVersionedSettingsDto, { expectedRevision: 3 });
    expect(await validate(revisionOnly)).toHaveLength(0);
    expect(BaseVersionedSettingsDto.resolveExpectedRevision(revisionOnly)).toBe(3);
  });
});
