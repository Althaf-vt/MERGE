import { DEFAULT_SYSTEM_SETTINGS, SYSTEM_SETTINGS_KEY } from '../../../domain/constants/system-settings.constants';
import { SystemSettingsSnapshot } from '../../../domain/interfaces/system-settings.types';
import { IGetSystemSettingsSnapshotUseCase } from '../../interfaces/system-settings.use-cases.interface';
import { GetDashboardPlatformStatusUseCase } from '../get-dashboard-platform-status.use-case';

describe('GetDashboardPlatformStatusUseCase', () => {
  it('maps platform control switches from system settings snapshot', async () => {
    const snapshot: SystemSettingsSnapshot = {
      ...DEFAULT_SYSTEM_SETTINGS,
      general: {
        ...DEFAULT_SYSTEM_SETTINGS.general,
        maintenanceMode: true,
      },
      authentication: {
        ...DEFAULT_SYSTEM_SETTINGS.authentication,
        allowRegistrations: false,
      },
      monetization: {
        ...DEFAULT_SYSTEM_SETTINGS.monetization,
        subscriptionsEnabled: true,
        priorityCreditsEnabled: false,
      },
      settingsKey: SYSTEM_SETTINGS_KEY,
      revision: 1,
      version: '1.0.0',
      lastUpdatedByAdminId: null,
      updatedAt: new Date(),
    };

    const mockSnapshotUseCase: jest.Mocked<IGetSystemSettingsSnapshotUseCase> = {
      execute: jest.fn<Promise<SystemSettingsSnapshot>, []>().mockResolvedValue(snapshot),
    };

    const useCase = new GetDashboardPlatformStatusUseCase(mockSnapshotUseCase);
    const result = await useCase.execute();

    expect(result).toEqual({
      maintenanceMode: true,
      allowRegistrations: false,
      subscriptionsEnabled: true,
      priorityCreditsEnabled: false,
      lumenEnabled: DEFAULT_SYSTEM_SETTINGS.aiFeatures.lumenEnabled,
      scenePartnerEnabled: DEFAULT_SYSTEM_SETTINGS.aiFeatures.scenePartnerEnabled,
    });
  });
});
