import { DEFAULT_SYSTEM_SETTINGS, SYSTEM_SETTINGS_KEY } from '../../../domain/constants/system-settings.constants';
import type { SystemSettingsSnapshot } from '../../../domain/interfaces/system-settings.types';
import type { PublicSettingsResponseDto } from '../../dtos/system-settings-response.dto';
import { SystemSettingsDtoMapper } from '../system-settings-dto.mapper';

describe('SystemSettingsDtoMapper.toPublicResponseDto', () => {
  it('returns exactly the client-facing fields from the current snapshot', () => {
    const defaults = DEFAULT_SYSTEM_SETTINGS;
    const general = { ...defaults.general, platformName: 'Example Platform', maintenanceMode: true };
    const authentication = { ...defaults.authentication, allowRegistrations: false, enableGoogleLogin: false };
    const monetization = { ...defaults.monetization, allowSubscriptionPurchases: false, priorityCreditsEnabled: false };
    const aiFeatures = { ...defaults.aiFeatures, scenePartnerEnabled: false, allowGenericSimulation: false };
    const snapshot: SystemSettingsSnapshot = {
      ...defaults,
      general,
      authentication,
      monetization,
      aiFeatures,
      settingsKey: SYSTEM_SETTINGS_KEY,
      revision: 4,
      version: '1.0.3',
      lastUpdatedByAdminId: 'admin-fixture',
      lastUpdatedSection: 'general',
    };

    const publicDto = SystemSettingsDtoMapper.toPublicResponseDto(snapshot);
    expect(publicDto).toStrictEqual({
      platformName: general.platformName,
      platformDescription: general.platformDescription,
      supportEmail: general.supportEmail,
      logoUrl: general.logoUrl,
      faviconUrl: general.faviconUrl,
      maintenanceMode: general.maintenanceMode,
      maintenanceMessage: general.maintenanceMessage,
      helpCenterUrl: general.helpCenterUrl,
      privacyPolicyUrl: general.privacyPolicyUrl,
      termsOfServiceUrl: general.termsOfServiceUrl,
      contactPhone: general.contactPhone,
      contactAddress: general.contactAddress,
      allowRegistrations: authentication.allowRegistrations,
      requireEmailVerification: authentication.requireEmailVerification,
      requireProfileCompletion: authentication.requireProfileCompletion,
      enableEmailLogin: authentication.enableEmailLogin,
      enableGoogleLogin: authentication.enableGoogleLogin,
      subscriptionsEnabled: monetization.subscriptionsEnabled,
      allowSubscriptionPurchases: monetization.allowSubscriptionPurchases,
      priorityCreditsEnabled: monetization.priorityCreditsEnabled,
      allowCreditPurchases: monetization.allowCreditPurchases,
      priorityIntroCreditCost: monetization.priorityIntroCreditCost,
      lumenEnabled: aiFeatures.lumenEnabled,
      scenePartnerEnabled: aiFeatures.scenePartnerEnabled,
      coachingModeEnabled: aiFeatures.coachingModeEnabled,
      allowGenericSimulation: aiFeatures.allowGenericSimulation,
      allowMatchBasedSimulation: aiFeatures.allowMatchBasedSimulation,
      maxSessionDurationMinutes: aiFeatures.maxSessionDurationMinutes,
    } satisfies PublicSettingsResponseDto);
    expect(publicDto).not.toHaveProperty('revision');
    expect(publicDto).not.toHaveProperty('version');
    const adminDto = SystemSettingsDtoMapper.toAdminResponseDto(snapshot);
    expect(adminDto.revision).toBe(4);
    expect(adminDto.version).toBe('1.0.3');
    expect(adminDto.notifications.templates).toHaveLength(defaults.notifications.templates.length);
    expect(adminDto.notifications.templates[0]).toEqual(defaults.notifications.templates[0]);
    expect(adminDto.notifications.templates[0]).not.toBe(defaults.notifications.templates[0]);
  });

  describe('toEnabledTemplateByKey', () => {
    it('returns a cloned enabled template by case-insensitive key and null for disabled or missing keys', () => {
      const templates = [
        { ...DEFAULT_SYSTEM_SETTINGS.notifications.templates[0], isEnabled: true },
        { ...DEFAULT_SYSTEM_SETTINGS.notifications.templates[1], isEnabled: false },
      ];

      const enabled = SystemSettingsDtoMapper.toEnabledTemplateByKey(templates, '  LUMENMATCHALERT  ');
      expect(enabled).toEqual(templates[0]);
      expect(enabled).not.toBe(templates[0]);

      expect(SystemSettingsDtoMapper.toEnabledTemplateByKey(templates, 'subscriptionExpiry')).toBeNull();
      expect(SystemSettingsDtoMapper.toEnabledTemplateByKey(templates, 'nonexistent_key')).toBeNull();
      expect(SystemSettingsDtoMapper.toEnabledTemplateByKey(templates, '   ')).toBeNull();
    });
  });
});
