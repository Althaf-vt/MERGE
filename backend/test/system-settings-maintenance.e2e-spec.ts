import { HttpStatus, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { Server } from 'node:http';
import request from 'supertest';
import { SYSTEM_SETTINGS_FACADE } from '../src/modules/system-settings/application/interfaces/system-settings-facade.interface';
import { DEFAULT_SYSTEM_SETTINGS } from '../src/modules/system-settings/domain/constants/system-settings.constants';
import { MaintenanceModeGuard } from '../src/modules/system-settings/presentation/guards/maintenance-mode.guard';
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

const { AUTH, GLOBAL_PREFIX } = API_ENDPOINTS;
const authPath = (endpoint: string): string => `/${GLOBAL_PREFIX}/${AUTH.BASE}/${endpoint}`;
const policy = {
  ...DEFAULT_SYSTEM_SETTINGS.general,
  maintenanceMode: true,
  maintenanceMessage: 'Maintenance test notice',
};
const refreshToken = 'test-refresh-token';
const cookie = `${COOKIE_NAMES.USER_REFRESH_TOKEN}=${refreshToken}`;
describe('Auth routes during maintenance', () => {
  let app: INestApplication;
  let server: Server;
  const logout = jest.fn<Promise<void>, [string?]>().mockResolvedValue(undefined);
  const refresh = jest
    .fn<ReturnType<IRefreshTokenUseCase['execute']>, Parameters<IRefreshTokenUseCase['execute']>>()
    .mockRejectedValue(new DomainException(ErrorCode.TOKEN_INVALID, 'Test token rejected'));

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: APP_GUARD, useClass: MaintenanceModeGuard },
        { provide: SYSTEM_SETTINGS_FACADE, useValue: { getGeneralPolicy: () => Promise.resolve(policy) } },
        { provide: LOGOUT_USE_CASE, useValue: { execute: logout } },
        { provide: REFRESH_TOKEN_USE_CASE, useValue: { execute: refresh } },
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
  });

  afterAll(async () => {
    await app?.close();
  });

  it('passes the refresh cookie to token validation', async () => {
    await request(server).post(authPath(AUTH.REFRESH)).set('Cookie', cookie).expect(HttpStatus.UNAUTHORIZED);
    expect(refresh).toHaveBeenCalledWith({ refreshToken });
  });

  it('lets logout reach its use case', async () => {
    await request(server).post(authPath(AUTH.LOGOUT)).set('Cookie', cookie).expect(HttpStatus.OK);
    expect(logout).toHaveBeenCalledWith(refreshToken);
  });

  it('returns 503 and the configured message for a non-bypassed route', async () => {
    const response = await request(server).post(authPath(AUTH.REGISTER)).expect(HttpStatus.SERVICE_UNAVAILABLE);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: ErrorCode.SERVICE_UNAVAILABLE, message: policy.maintenanceMessage },
    });
  });
});
