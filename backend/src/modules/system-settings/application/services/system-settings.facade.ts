import { Inject, Injectable } from '@nestjs/common';
import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationSettingsProps,
  NotificationTemplateRecord,
  SupportSettingsProps,
  SystemSettingsSnapshot,
} from '../../domain/interfaces/system-settings.types';
import { PublicSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { INotificationSettingsFacade } from '../interfaces/notification-settings-facade.interface';
import { ISystemSettingsFacade } from '../interfaces/system-settings-facade.interface';
import {
  GET_PUBLIC_SETTINGS_USE_CASE,
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  IGetPublicSettingsUseCase,
  IGetSystemSettingsSnapshotUseCase,
} from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';

@Injectable()
export class SystemSettingsFacade implements ISystemSettingsFacade, INotificationSettingsFacade {
  constructor(
    @Inject(GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE)
    private readonly _getSnapshotUseCase: IGetSystemSettingsSnapshotUseCase,
    @Inject(GET_PUBLIC_SETTINGS_USE_CASE)
    private readonly _getPublicSettingsUseCase: IGetPublicSettingsUseCase,
  ) {}

  getSnapshot(): Promise<SystemSettingsSnapshot> {
    return this._getSnapshotUseCase.execute();
  }

  getPublicSettings(): Promise<PublicSettingsResponseDto> {
    return this._getPublicSettingsUseCase.execute();
  }

  async isMaintenanceModeActive(): Promise<boolean> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.general.maintenanceMode;
  }

  async getGeneralPolicy(): Promise<GeneralSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.general;
  }

  async getAuthPolicy(): Promise<AuthSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.authentication;
  }

  async getMonetizationPolicy(): Promise<MonetizationSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.monetization;
  }

  async getAiFeaturesPolicy(): Promise<AiFeaturesSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.aiFeatures;
  }

  async getModerationPolicy(): Promise<ModerationSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.moderation;
  }

  async getSupportPolicy(): Promise<SupportSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.support;
  }

  async getNotificationPolicy(): Promise<NotificationSettingsProps> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return snapshot.notifications;
  }

  async getTemplateByKey(key: string): Promise<NotificationTemplateRecord | null> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return SystemSettingsDtoMapper.toEnabledTemplateByKey(snapshot.notifications.templates, key);
  }
}
