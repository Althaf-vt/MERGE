import { DEFAULT_NOTIFICATION_TEMPLATE_COPY } from '../../domain/constants/system-settings.constants';
import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationTemplateCatalogEntryInput,
  NotificationTemplateCopy,
  NotificationTemplateRecord,
  NotificationTemplatesMap,
  SupportSettingsProps,
  SupportSlaDefaults,
  SystemSettingsSnapshot,
  UpdateNotificationsInput,
} from '../../domain/interfaces/system-settings.types';
import { AdminSystemSettingsResponseDto, PublicSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateAiFeaturesSettingsDto, UpdateModerationSettingsDto } from '../dtos/update-ai-moderation-settings.dto';
import { UpdateAuthSettingsDto, UpdateMonetizationSettingsDto } from '../dtos/update-auth-monetization-settings.dto';
import { UpdateGeneralSettingsDto } from '../dtos/update-general-settings.dto';
import {
  UpdateNotificationSettingsDto,
  UpdateSupportSettingsDto,
} from '../dtos/update-support-notifications-settings.dto';

export class SystemSettingsDtoMapper {
  public static toAdminResponseDto(snapshot: SystemSettingsSnapshot): AdminSystemSettingsResponseDto {
    return {
      id: snapshot.id ?? '',
      version: snapshot.revision,
      general: { ...snapshot.general },
      authentication: { ...snapshot.authentication },
      monetization: { ...snapshot.monetization },
      aiFeatures: { ...snapshot.aiFeatures },
      moderation: { ...snapshot.moderation },
      support: {
        ...snapshot.support,
        supportSlaDefaults: SystemSettingsDtoMapper._cloneSlaDefaults(snapshot.support.supportSlaDefaults),
      },
      notifications: {
        ...snapshot.notifications,
        templates: SystemSettingsDtoMapper.toLegacyTemplatesMap(snapshot.notifications.templates),
      },
      lastUpdatedByAdminId: snapshot.lastUpdatedByAdminId ?? null,
      lastUpdatedSection: snapshot.lastUpdatedSection ?? null,
      updatedAt: snapshot.updatedAt ?? null,
    };
  }

  public static toPublicResponseDto(snapshot: SystemSettingsSnapshot): PublicSettingsResponseDto {
    return {
      platformName: snapshot.general.platformName,
      platformDescription: snapshot.general.platformDescription,
      supportEmail: snapshot.general.supportEmail,
      logoUrl: snapshot.general.logoUrl,
      faviconUrl: snapshot.general.faviconUrl,
      maintenanceMode: snapshot.general.maintenanceMode,
      maintenanceMessage: snapshot.general.maintenanceMessage,
      helpCenterUrl: snapshot.general.helpCenterUrl,
      privacyPolicyUrl: snapshot.general.privacyPolicyUrl,
      termsOfServiceUrl: snapshot.general.termsOfServiceUrl,
      contactPhone: snapshot.general.contactPhone,
      contactAddress: snapshot.general.contactAddress,
      allowRegistrations: snapshot.authentication.allowRegistrations,
      requireEmailVerification: snapshot.authentication.requireEmailVerification,
      requireProfileCompletion: snapshot.authentication.requireProfileCompletion,
      enableEmailLogin: snapshot.authentication.enableEmailLogin,
      enableGoogleLogin: snapshot.authentication.enableGoogleLogin,
      lumenEnabled: snapshot.aiFeatures.lumenEnabled,
      scenePartnerEnabled: snapshot.aiFeatures.scenePartnerEnabled,
      coachingModeEnabled: snapshot.aiFeatures.coachingModeEnabled,
      allowGenericSimulation: snapshot.aiFeatures.allowGenericSimulation,
      allowMatchBasedSimulation: snapshot.aiFeatures.allowMatchBasedSimulation,
      maxSessionDurationMinutes: snapshot.aiFeatures.maxSessionDurationMinutes,
      subscriptionsEnabled: snapshot.monetization.subscriptionsEnabled,
      allowSubscriptionPurchases: snapshot.monetization.allowSubscriptionPurchases,
      priorityCreditsEnabled: snapshot.monetization.priorityCreditsEnabled,
      allowCreditPurchases: snapshot.monetization.allowCreditPurchases,
      priorityIntroCreditCost: snapshot.monetization.priorityIntroCreditCost,
    };
  }

  public static toGeneralProps(dto: UpdateGeneralSettingsDto): GeneralSettingsProps {
    return {
      platformName: dto.platformName,
      platformDescription: dto.platformDescription,
      supportEmail: dto.supportEmail,
      logoUrl: dto.logoUrl,
      faviconUrl: dto.faviconUrl,
      maintenanceMode: dto.maintenanceMode,
      maintenanceMessage: dto.maintenanceMessage,
      helpCenterUrl: dto.helpCenterUrl,
      privacyPolicyUrl: dto.privacyPolicyUrl,
      termsOfServiceUrl: dto.termsOfServiceUrl,
      contactPhone: dto.contactPhone,
      contactAddress: dto.contactAddress,
    };
  }

  public static toAuthProps(dto: UpdateAuthSettingsDto): AuthSettingsProps {
    return {
      allowRegistrations: dto.allowRegistrations,
      requireEmailVerification: dto.requireEmailVerification,
      requireProfileCompletion: dto.requireProfileCompletion,
      enableEmailLogin: dto.enableEmailLogin,
      enableGoogleLogin: dto.enableGoogleLogin,
      sessionTimeoutDays: dto.sessionTimeoutDays,
      maxFailedLoginAttempts: dto.maxFailedLoginAttempts,
      lockoutDurationMinutes: dto.lockoutDurationMinutes,
      verificationLinkExpiryHours: dto.verificationLinkExpiryHours,
    };
  }

  public static toMonetizationProps(dto: UpdateMonetizationSettingsDto): MonetizationSettingsProps {
    return {
      subscriptionsEnabled: dto.subscriptionsEnabled,
      priorityCreditsEnabled: dto.priorityCreditsEnabled,
      priorityIntroCreditCost: dto.priorityIntroCreditCost,
      allowSubscriptionPurchases: dto.allowSubscriptionPurchases,
      allowCreditPurchases: dto.allowCreditPurchases,
    };
  }

  public static toAiFeaturesProps(dto: UpdateAiFeaturesSettingsDto): AiFeaturesSettingsProps {
    return {
      lumenEnabled: dto.lumenEnabled,
      lumenDraftGenerationEnabled: dto.lumenDraftGenerationEnabled,
      lumenFreeDailyQuota: dto.lumenFreeDailyQuota,
      lumenPremiumDailyQuota: dto.lumenPremiumDailyQuota,
      lumenRecommendationExpiryHours: dto.lumenRecommendationExpiryHours,
      lumenMaxPendingBacklog: dto.lumenMaxPendingBacklog,
      scenePartnerEnabled: dto.scenePartnerEnabled,
      coachingModeEnabled: dto.coachingModeEnabled,
      allowGenericSimulation: dto.allowGenericSimulation,
      allowMatchBasedSimulation: dto.allowMatchBasedSimulation,
      maxSessionDurationMinutes: dto.maxSessionDurationMinutes,
    };
  }

  public static toModerationProps(dto: UpdateModerationSettingsDto): ModerationSettingsProps {
    return {
      sentinelEnabled: dto.sentinelEnabled,
      toxicityThreshold: dto.toxicityThreshold,
    };
  }

  public static toSupportProps(dto: UpdateSupportSettingsDto): SupportSettingsProps {
    return {
      supportMaxActiveTicketsPerAdmin: dto.supportMaxActiveTicketsPerAdmin,
      supportSlaDefaults: SystemSettingsDtoMapper._cloneSlaDefaults(dto.supportSlaDefaults),
      supportWaitingForUserAutoResolveDays: dto.supportWaitingForUserAutoResolveDays,
      supportResolvedAutoCloseDays: dto.supportResolvedAutoCloseDays,
    };
  }

  public static toNotificationProps(
    dto: UpdateNotificationSettingsDto,
    currentTemplates: readonly NotificationTemplateRecord[],
  ): UpdateNotificationsInput {
    return {
      pushNotificationsEnabled: dto.pushNotificationsEnabled,
      emailNotificationsEnabled: dto.emailNotificationsEnabled,
      recommendationRemindersEnabled: dto.recommendationRemindersEnabled,
      subscriptionExpiryWarningsEnabled: dto.subscriptionExpiryWarningsEnabled,
      inactiveUserPromptDays: dto.inactiveUserPromptDays,
      templates: SystemSettingsDtoMapper._mapLegacyCopyOntoCatalog(dto.templates, currentTemplates),
    };
  }

  /** Temporary projection from record array to legacy 4-key Admin wire map until Batch 12. */
  public static toLegacyTemplatesMap(templates: readonly NotificationTemplateRecord[]): NotificationTemplatesMap {
    const byKey = new Map<string, NotificationTemplateCopy>(
      templates.map((record) => [record.key, { subject: record.subject, body: record.body }]),
    );

    return {
      lumenMatchAlert: {
        ...(byKey.get('lumenMatchAlert') ?? DEFAULT_NOTIFICATION_TEMPLATE_COPY.lumenMatchAlert),
      },
      subscriptionExpiry: {
        ...(byKey.get('subscriptionExpiry') ?? DEFAULT_NOTIFICATION_TEMPLATE_COPY.subscriptionExpiry),
      },
      inactivityReminder: {
        ...(byKey.get('inactivityReminder') ?? DEFAULT_NOTIFICATION_TEMPLATE_COPY.inactivityReminder),
      },
      maintenanceNotice: {
        ...(byKey.get('maintenanceNotice') ?? DEFAULT_NOTIFICATION_TEMPLATE_COPY.maintenanceNotice),
      },
    };
  }

  private static _mapLegacyCopyOntoCatalog(
    legacyMap: NotificationTemplatesMap,
    currentTemplates: readonly NotificationTemplateRecord[],
  ): NotificationTemplateCatalogEntryInput[] {
    const legacyCopyByKey = new Map<string, NotificationTemplateCopy>([
      ['lumenMatchAlert', legacyMap.lumenMatchAlert],
      ['subscriptionExpiry', legacyMap.subscriptionExpiry],
      ['inactivityReminder', legacyMap.inactivityReminder],
      ['maintenanceNotice', legacyMap.maintenanceNotice],
    ]);

    return currentTemplates.map((record) => {
      const copyEdit = legacyCopyByKey.get(record.key);
      return {
        id: record.id,
        key: record.key,
        name: record.name,
        description: record.description,
        subject: copyEdit ? copyEdit.subject : record.subject,
        body: copyEdit ? copyEdit.body : record.body,
        isCore: record.isCore,
        isEnabled: record.isEnabled,
      };
    });
  }

  private static _cloneSlaDefaults(slaDefaults: SupportSlaDefaults): SupportSlaDefaults {
    return {
      P0: { ...slaDefaults.P0 },
      P1: { ...slaDefaults.P1 },
      P2: { ...slaDefaults.P2 },
      P3: { ...slaDefaults.P3 },
    };
  }
}
