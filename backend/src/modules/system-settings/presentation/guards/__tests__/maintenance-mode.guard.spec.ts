import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { API_ENDPOINTS } from '../../../../../shared/presentation/constants/api-endpoints.constant';
import { SYSTEM_SETTINGS_FACADE } from '../../../application/interfaces/system-settings-facade.interface';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../../domain/constants/system-settings-error-messages.constant';
import { DEFAULT_SYSTEM_SETTINGS } from '../../../domain/constants/system-settings.constants';
import type { GeneralSettingsProps } from '../../../domain/interfaces/system-settings.types';
import { MaintenanceModeGuard } from '../maintenance-mode.guard';

const { ADMIN, AUTH, GLOBAL_PREFIX, HEALTH, SETTINGS, SUPPORT_APPEALS } = API_ENDPOINTS;
const contextFor = (...segments: string[]) =>
  new ExecutionContextHost([{ path: `/${[GLOBAL_PREFIX, ...segments].join('/')}` }]);
describe('MaintenanceModeGuard', () => {
  let guard: MaintenanceModeGuard;
  const getGeneralPolicy = jest.fn<Promise<GeneralSettingsProps>, []>();
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [MaintenanceModeGuard, { provide: SYSTEM_SETTINGS_FACADE, useValue: { getGeneralPolicy } }],
    }).compile();
    guard = moduleRef.get(MaintenanceModeGuard);
  });

  beforeEach(() => {
    getGeneralPolicy.mockReset().mockResolvedValue({ ...DEFAULT_SYSTEM_SETTINGS.general, maintenanceMode: true });
  });

  it.each([
    [ADMIN.AUTH.BASE, ADMIN.AUTH.LOGIN],
    [HEALTH],
    [SETTINGS.BASE, SETTINGS.PUBLIC],
    [SUPPORT_APPEALS.BASE, SUPPORT_APPEALS.OTP_REQUEST],
    [AUTH.BASE, AUTH.REFRESH],
    [AUTH.BASE, AUTH.LOGOUT],
  ])('bypasses %s without fetching policy', async (...segments) => {
    await expect(guard.canActivate(contextFor(...segments))).resolves.toBe(true);
    expect(getGeneralPolicy).not.toHaveBeenCalled();
  });

  it('allows ordinary endpoints when maintenance is off', async () => {
    getGeneralPolicy.mockResolvedValue(DEFAULT_SYSTEM_SETTINGS.general);
    await expect(guard.canActivate(contextFor(AUTH.BASE, AUTH.REGISTER))).resolves.toBe(true);
  });

  it('uses the fallback message for a path that only shares the refresh prefix', async () => {
    getGeneralPolicy.mockResolvedValue({
      ...DEFAULT_SYSTEM_SETTINGS.general,
      maintenanceMode: true,
      maintenanceMessage: '',
    });
    await expect(guard.canActivate(contextFor(AUTH.BASE, `${AUTH.REFRESH}-other`))).rejects.toMatchObject({
      code: ErrorCode.SERVICE_UNAVAILABLE,
      message: SYSTEM_SETTINGS_ERROR_MESSAGES.MAINTENANCE_ACTIVE,
    });
  });
});
