import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';
import {
  DEFAULT_SYSTEM_SETTINGS,
  SYSTEM_SETTINGS_BOUNDS,
  SYSTEM_SETTINGS_DEFAULT_REVISION,
  SYSTEM_SETTINGS_KEY,
} from '../constants/system-settings.constants';
import { SettingsSection } from '../enums/system-settings.enums';
import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationSettingsProps,
  SupportSettingsProps,
  SystemSettingsAggregateProps,
  SystemSettingsSnapshot,
} from '../interfaces/system-settings.types';
import { HttpUrlVO } from '../value-objects/http-url.vo';
import { NotificationTemplateVO } from '../value-objects/notification-template.vo';
import { SlaPriorityWindowVO } from '../value-objects/sla-priority-window.vo';
import { SystemSettingsVersionVO } from '../value-objects/system-settings-version.vo';

export class SystemSettingsAggregate {
  private readonly _props: SystemSettingsAggregateProps;

  private constructor(props: SystemSettingsAggregateProps) {
    this._props = {
      ...props,
      general: { ...props.general },
      authentication: { ...props.authentication },
      monetization: { ...props.monetization },
      aiFeatures: { ...props.aiFeatures },
      moderation: { ...props.moderation },
      support: SystemSettingsAggregate._cloneSupport(props.support),
      notifications: SystemSettingsAggregate._cloneNotifications(props.notifications),
    };
  }

  public static createDefault(): SystemSettingsAggregate {
    const now = new Date();
    return new SystemSettingsAggregate({
      settingsKey: SYSTEM_SETTINGS_KEY,
      revision: SYSTEM_SETTINGS_DEFAULT_REVISION,
      version: SystemSettingsVersionVO.createDefault().getValue(),
      ...DEFAULT_SYSTEM_SETTINGS,
      lastUpdatedByAdminId: null,
      lastUpdatedSection: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static restore(snapshot: SystemSettingsSnapshot): SystemSettingsAggregate {
    if (
      typeof snapshot.revision !== 'number' ||
      !Number.isSafeInteger(snapshot.revision) ||
      snapshot.revision < SYSTEM_SETTINGS_DEFAULT_REVISION
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_LEGACY_VERSION_REVISION,
      );
    }

    const validatedVersion = SystemSettingsVersionVO.fromString(snapshot.version).getValue();
    return new SystemSettingsAggregate({
      ...snapshot,
      version: validatedVersion,
    });
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get settingsKey(): string {
    return this._props.settingsKey;
  }

  get revision(): number {
    return this._props.revision;
  }

  get version(): string {
    return this._props.version;
  }

  /** Computes the next SemVer string for a settings update without mutating this aggregate. */
  public computeNextVersion(bumpType: 'patch' | 'minor' = 'patch'): string {
    const current = SystemSettingsVersionVO.fromString(this._props.version);
    return (bumpType === 'minor' ? current.bumpMinor() : current.bumpPatch()).getValue();
  }

  get general(): GeneralSettingsProps {
    return { ...this._props.general };
  }

  get authentication(): AuthSettingsProps {
    return { ...this._props.authentication };
  }

  get monetization(): MonetizationSettingsProps {
    return { ...this._props.monetization };
  }

  get aiFeatures(): AiFeaturesSettingsProps {
    return { ...this._props.aiFeatures };
  }

  get moderation(): ModerationSettingsProps {
    return { ...this._props.moderation };
  }

  get support(): SupportSettingsProps {
    return SystemSettingsAggregate._cloneSupport(this._props.support);
  }

  get notifications(): NotificationSettingsProps {
    return SystemSettingsAggregate._cloneNotifications(this._props.notifications);
  }

  updateGeneral(next: GeneralSettingsProps, adminId: string): void {
    const platformName = next.platformName.trim();
    if (
      platformName.length < SYSTEM_SETTINGS_BOUNDS.PLATFORM_NAME_MIN_LENGTH ||
      platformName.length > SYSTEM_SETTINGS_BOUNDS.PLATFORM_NAME_MAX_LENGTH
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_PLATFORM_NAME);
    }

    this._props.general = {
      platformName,
      platformDescription: next.platformDescription.trim(),
      supportEmail: new EmailVO(next.supportEmail).getValue(),
      logoUrl: HttpUrlVO.fromOptional(next.logoUrl, 'logoUrl').getValue(),
      faviconUrl: HttpUrlVO.fromOptional(next.faviconUrl, 'faviconUrl').getValue(),
      maintenanceMode: next.maintenanceMode,
      maintenanceMessage: next.maintenanceMessage.trim(),
      helpCenterUrl: HttpUrlVO.fromOptional(next.helpCenterUrl, 'helpCenterUrl').getValue(),
      privacyPolicyUrl: HttpUrlVO.fromOptional(next.privacyPolicyUrl, 'privacyPolicyUrl').getValue(),
      termsOfServiceUrl: HttpUrlVO.fromOptional(next.termsOfServiceUrl, 'termsOfServiceUrl').getValue(),
      contactPhone: next.contactPhone.trim(),
      contactAddress: next.contactAddress.trim(),
    };
    this._touch(SettingsSection.GENERAL, adminId);
  }

  updateAuthentication(next: AuthSettingsProps, adminId: string): void {
    if (!next.enableEmailLogin && !next.enableGoogleLogin) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.AT_LEAST_ONE_LOGIN_METHOD);
    }

    this._assertRange(
      next.sessionTimeoutDays,
      SYSTEM_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MIN,
      SYSTEM_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MAX,
      'sessionTimeoutDays',
    );
    this._assertRange(
      next.maxFailedLoginAttempts,
      SYSTEM_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MIN,
      SYSTEM_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MAX,
      'maxFailedLoginAttempts',
    );
    this._assertRange(
      next.lockoutDurationMinutes,
      SYSTEM_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MIN,
      SYSTEM_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MAX,
      'lockoutDurationMinutes',
    );
    this._assertRange(
      next.verificationLinkExpiryHours,
      SYSTEM_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MIN,
      SYSTEM_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MAX,
      'verificationLinkExpiryHours',
    );

    this._props.authentication = { ...next };
    this._touch(SettingsSection.AUTHENTICATION, adminId);
  }

  updateMonetization(next: MonetizationSettingsProps, adminId: string): void {
    if (!next.subscriptionsEnabled && next.allowSubscriptionPurchases) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.SUBSCRIPTION_PURCHASE_REQUIRES_MASTER_SWITCH,
      );
    }

    if (!next.priorityCreditsEnabled && next.allowCreditPurchases) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.CREDIT_PURCHASE_REQUIRES_MASTER_SWITCH,
      );
    }

    if (
      !Number.isInteger(next.priorityIntroCreditCost) ||
      next.priorityIntroCreditCost < SYSTEM_SETTINGS_BOUNDS.PRIORITY_CREDIT_COST_MIN
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_CREDIT_COST);
    }

    this._props.monetization = { ...next };
    this._touch(SettingsSection.MONETIZATION, adminId);
  }

  updateAiFeatures(next: AiFeaturesSettingsProps, adminId: string): void {
    this._assertRange(
      next.lumenFreeDailyQuota,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MIN,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MAX,
      'lumenFreeDailyQuota',
    );
    this._assertRange(
      next.lumenPremiumDailyQuota,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MIN,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MAX,
      'lumenPremiumDailyQuota',
    );
    if (next.lumenPremiumDailyQuota < next.lumenFreeDailyQuota) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.PREMIUM_QUOTA_LESS_THAN_FREE,
      );
    }

    this._assertRange(
      next.lumenRecommendationExpiryHours,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MIN,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MAX,
      'lumenRecommendationExpiryHours',
    );
    this._assertRange(
      next.lumenMaxPendingBacklog,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_BACKLOG_MIN,
      SYSTEM_SETTINGS_BOUNDS.LUMEN_BACKLOG_MAX,
      'lumenMaxPendingBacklog',
    );
    this._assertRange(
      next.maxSessionDurationMinutes,
      SYSTEM_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MIN,
      SYSTEM_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MAX,
      'maxSessionDurationMinutes',
    );

    this._props.aiFeatures = { ...next };
    this._touch(SettingsSection.AI_FEATURES, adminId);
  }

  updateModeration(next: ModerationSettingsProps, adminId: string): void {
    this._assertRange(
      next.toxicityThreshold,
      SYSTEM_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN,
      SYSTEM_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX,
      'toxicityThreshold',
    );

    this._props.moderation = { ...next };
    this._touch(SettingsSection.MODERATION, adminId);
  }

  updateSupport(next: SupportSettingsProps, adminId: string): void {
    this._assertRange(
      next.supportMaxActiveTicketsPerAdmin,
      SYSTEM_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MIN,
      SYSTEM_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MAX,
      'supportMaxActiveTicketsPerAdmin',
    );
    this._assertRange(
      next.supportWaitingForUserAutoResolveDays,
      SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MIN,
      SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MAX,
      'supportWaitingForUserAutoResolveDays',
    );
    this._assertRange(
      next.supportResolvedAutoCloseDays,
      SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MIN,
      SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MAX,
      'supportResolvedAutoCloseDays',
    );

    this._props.support = {
      ...next,
      supportSlaDefaults: {
        P0: new SlaPriorityWindowVO(next.supportSlaDefaults.P0, 'P0').toJSON(),
        P1: new SlaPriorityWindowVO(next.supportSlaDefaults.P1, 'P1').toJSON(),
        P2: new SlaPriorityWindowVO(next.supportSlaDefaults.P2, 'P2').toJSON(),
        P3: new SlaPriorityWindowVO(next.supportSlaDefaults.P3, 'P3').toJSON(),
      },
    };
    this._touch(SettingsSection.SUPPORT, adminId);
  }

  updateNotifications(next: NotificationSettingsProps, adminId: string): void {
    this._assertRange(
      next.inactiveUserPromptDays,
      SYSTEM_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MIN,
      SYSTEM_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MAX,
      'inactiveUserPromptDays',
    );

    this._props.notifications = {
      ...next,
      templates: {
        lumenMatchAlert: new NotificationTemplateVO(next.templates.lumenMatchAlert, 'lumenMatchAlert').toJSON(),
        subscriptionExpiry: new NotificationTemplateVO(
          next.templates.subscriptionExpiry,
          'subscriptionExpiry',
        ).toJSON(),
        inactivityReminder: new NotificationTemplateVO(
          next.templates.inactivityReminder,
          'inactivityReminder',
        ).toJSON(),
        maintenanceNotice: new NotificationTemplateVO(next.templates.maintenanceNotice, 'maintenanceNotice').toJSON(),
      },
    };
    this._touch(SettingsSection.NOTIFICATIONS, adminId);
  }

  toSnapshot(): SystemSettingsSnapshot {
    return {
      id: this._props.id,
      settingsKey: this._props.settingsKey,
      revision: this._props.revision,
      version: this._props.version,
      general: this.general,
      authentication: this.authentication,
      monetization: this.monetization,
      aiFeatures: this.aiFeatures,
      moderation: this.moderation,
      support: this.support,
      notifications: this.notifications,
      lastUpdatedByAdminId: this._props.lastUpdatedByAdminId ?? null,
      lastUpdatedSection: this._props.lastUpdatedSection ?? null,
      createdAt: this._props.createdAt,
      updatedAt: this._props.updatedAt,
    };
  }

  private static _cloneSupport(support: SupportSettingsProps): SupportSettingsProps {
    return {
      ...support,
      supportSlaDefaults: {
        P0: { ...support.supportSlaDefaults.P0 },
        P1: { ...support.supportSlaDefaults.P1 },
        P2: { ...support.supportSlaDefaults.P2 },
        P3: { ...support.supportSlaDefaults.P3 },
      },
    };
  }

  private static _cloneNotifications(notifications: NotificationSettingsProps): NotificationSettingsProps {
    return {
      ...notifications,
      templates: {
        lumenMatchAlert: { ...notifications.templates.lumenMatchAlert },
        subscriptionExpiry: { ...notifications.templates.subscriptionExpiry },
        inactivityReminder: { ...notifications.templates.inactivityReminder },
        maintenanceNotice: { ...notifications.templates.maintenanceNotice },
      },
    };
  }

  private _assertRange(value: number, min: number, max: number, field: string): void {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_NUMBER_RANGE(field, min, max),
      );
    }
  }

  private _touch(section: SettingsSection, adminId: string): void {
    this._props.lastUpdatedSection = section;
    this._props.lastUpdatedByAdminId = adminId;
    this._props.updatedAt = new Date();
  }
}
