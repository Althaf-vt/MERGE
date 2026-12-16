import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AI_FEATURES_SETTINGS_FACADE } from './application/interfaces/ai-features-settings-facade.interface';
import { AUTH_SETTINGS_FACADE } from './application/interfaces/auth-settings-facade.interface';
import { GENERAL_SETTINGS_FACADE } from './application/interfaces/general-settings-facade.interface';
import { MONETIZATION_SETTINGS_FACADE } from './application/interfaces/monetization-settings-facade.interface';
import { NOTIFICATION_SETTINGS_FACADE } from './application/interfaces/notification-settings-facade.interface';
import { SYSTEM_SETTINGS_ADMIN_FACADE } from './application/interfaces/system-settings-admin-facade.interface';
import { SYSTEM_SETTINGS_CACHE_SERVICE } from './application/interfaces/system-settings-cache.interface';
import { SYSTEM_SETTINGS_FACADE } from './application/interfaces/system-settings-facade.interface';
import { GET_DASHBOARD_PLATFORM_STATUS_USE_CASE } from './application/interfaces/get-dashboard-platform-status.use-case.interface';
import { SYSTEM_SETTINGS_METRICS_FACADE } from './application/interfaces/system-settings-metrics-facade.interface';
import {
  GET_ADMIN_SETTINGS_USE_CASE,
  GET_PUBLIC_SETTINGS_USE_CASE,
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  UPDATE_AI_FEATURES_SETTINGS_USE_CASE,
  UPDATE_AUTH_SETTINGS_USE_CASE,
  UPDATE_GENERAL_SETTINGS_USE_CASE,
  UPDATE_MODERATION_SETTINGS_USE_CASE,
  UPDATE_MONETIZATION_SETTINGS_USE_CASE,
  UPDATE_NOTIFICATION_SETTINGS_USE_CASE,
  UPDATE_SUPPORT_SETTINGS_USE_CASE,
} from './application/interfaces/system-settings.use-cases.interface';
import { SystemSettingsAdminFacade } from './application/services/system-settings-admin.facade';
import { SystemSettingsFacade } from './application/services/system-settings.facade';
import { SystemSettingsMetricsFacade } from './application/services/system-settings-metrics.facade';
import { GetAdminSettingsUseCase } from './application/use-cases/get-admin-settings.use-case';
import { GetDashboardPlatformStatusUseCase } from './application/use-cases/get-dashboard-platform-status.use-case';
import { GetPublicSettingsUseCase } from './application/use-cases/get-public-settings.use-case';
import { GetSystemSettingsSnapshotUseCase } from './application/use-cases/get-system-settings-snapshot.use-case';
import { UpdateAiFeaturesSettingsUseCase } from './application/use-cases/update-ai-features-settings.use-case';
import { UpdateAuthSettingsUseCase } from './application/use-cases/update-auth-settings.use-case';
import { UpdateGeneralSettingsUseCase } from './application/use-cases/update-general-settings.use-case';
import { UpdateModerationSettingsUseCase } from './application/use-cases/update-moderation-settings.use-case';
import { UpdateMonetizationSettingsUseCase } from './application/use-cases/update-monetization-settings.use-case';
import { UpdateNotificationSettingsUseCase } from './application/use-cases/update-notification-settings.use-case';
import { UpdateSupportSettingsUseCase } from './application/use-cases/update-support-settings.use-case';
import { SYSTEM_SETTINGS_REPOSITORY } from './domain/interfaces/system-settings-repository.interface';
import { MongoSystemSettingsRepository } from './infrastructure/persistence/mongo-system-settings.repository';
import { SystemSettingsSchema, SystemSettingsSchemaClass } from './infrastructure/persistence/system-settings.schema';
import { SystemSettingsCacheService } from './infrastructure/services/system-settings-cache.service';
import { SystemSettingsSeederService } from './infrastructure/services/system-settings-seeder.service';
import { PublicSettingsController } from './presentation/controllers/public-settings.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: SystemSettingsSchemaClass.name, schema: SystemSettingsSchema }])],
  controllers: [PublicSettingsController],
  providers: [
    { provide: SYSTEM_SETTINGS_REPOSITORY, useClass: MongoSystemSettingsRepository },
    { provide: SYSTEM_SETTINGS_CACHE_SERVICE, useClass: SystemSettingsCacheService },
    SystemSettingsSeederService,
    { provide: GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE, useClass: GetSystemSettingsSnapshotUseCase },
    { provide: GET_DASHBOARD_PLATFORM_STATUS_USE_CASE, useClass: GetDashboardPlatformStatusUseCase },
    { provide: GET_ADMIN_SETTINGS_USE_CASE, useClass: GetAdminSettingsUseCase },
    { provide: GET_PUBLIC_SETTINGS_USE_CASE, useClass: GetPublicSettingsUseCase },
    { provide: UPDATE_GENERAL_SETTINGS_USE_CASE, useClass: UpdateGeneralSettingsUseCase },
    { provide: UPDATE_AUTH_SETTINGS_USE_CASE, useClass: UpdateAuthSettingsUseCase },
    { provide: UPDATE_MONETIZATION_SETTINGS_USE_CASE, useClass: UpdateMonetizationSettingsUseCase },
    { provide: UPDATE_AI_FEATURES_SETTINGS_USE_CASE, useClass: UpdateAiFeaturesSettingsUseCase },
    { provide: UPDATE_MODERATION_SETTINGS_USE_CASE, useClass: UpdateModerationSettingsUseCase },
    { provide: UPDATE_SUPPORT_SETTINGS_USE_CASE, useClass: UpdateSupportSettingsUseCase },
    { provide: UPDATE_NOTIFICATION_SETTINGS_USE_CASE, useClass: UpdateNotificationSettingsUseCase },
    { provide: SYSTEM_SETTINGS_FACADE, useClass: SystemSettingsFacade },
    { provide: AI_FEATURES_SETTINGS_FACADE, useExisting: SYSTEM_SETTINGS_FACADE },
    { provide: AUTH_SETTINGS_FACADE, useExisting: SYSTEM_SETTINGS_FACADE },
    { provide: GENERAL_SETTINGS_FACADE, useExisting: SYSTEM_SETTINGS_FACADE },
    { provide: MONETIZATION_SETTINGS_FACADE, useExisting: SYSTEM_SETTINGS_FACADE },
    { provide: NOTIFICATION_SETTINGS_FACADE, useExisting: SYSTEM_SETTINGS_FACADE },
    { provide: SYSTEM_SETTINGS_ADMIN_FACADE, useClass: SystemSettingsAdminFacade },
    { provide: SYSTEM_SETTINGS_METRICS_FACADE, useClass: SystemSettingsMetricsFacade },
  ],
  exports: [
    SYSTEM_SETTINGS_FACADE,
    AI_FEATURES_SETTINGS_FACADE,
    AUTH_SETTINGS_FACADE,
    GENERAL_SETTINGS_FACADE,
    MONETIZATION_SETTINGS_FACADE,
    NOTIFICATION_SETTINGS_FACADE,
    SYSTEM_SETTINGS_ADMIN_FACADE,
    SYSTEM_SETTINGS_METRICS_FACADE,
  ],
})
export class SystemSettingsModule {}
