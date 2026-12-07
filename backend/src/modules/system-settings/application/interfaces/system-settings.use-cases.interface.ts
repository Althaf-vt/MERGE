import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';
import { AdminSystemSettingsResponseDto, PublicSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateAiFeaturesSettingsDto, UpdateModerationSettingsDto } from '../dtos/update-ai-moderation-settings.dto';
import { UpdateAuthSettingsDto, UpdateMonetizationSettingsDto } from '../dtos/update-auth-monetization-settings.dto';
import { UpdateGeneralSettingsDto } from '../dtos/update-general-settings.dto';
import {
  UpdateNotificationSettingsDto,
  UpdateSupportSettingsDto,
} from '../dtos/update-support-notifications-settings.dto';

export const GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE = 'GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE';
export const GET_ADMIN_SETTINGS_USE_CASE = 'GET_ADMIN_SETTINGS_USE_CASE';
export const GET_PUBLIC_SETTINGS_USE_CASE = 'GET_PUBLIC_SETTINGS_USE_CASE';

export const UPDATE_GENERAL_SETTINGS_USE_CASE = 'UPDATE_GENERAL_SETTINGS_USE_CASE';
export const UPDATE_AUTH_SETTINGS_USE_CASE = 'UPDATE_AUTH_SETTINGS_USE_CASE';
export const UPDATE_MONETIZATION_SETTINGS_USE_CASE = 'UPDATE_MONETIZATION_SETTINGS_USE_CASE';
export const UPDATE_AI_FEATURES_SETTINGS_USE_CASE = 'UPDATE_AI_FEATURES_SETTINGS_USE_CASE';
export const UPDATE_MODERATION_SETTINGS_USE_CASE = 'UPDATE_MODERATION_SETTINGS_USE_CASE';
export const UPDATE_SUPPORT_SETTINGS_USE_CASE = 'UPDATE_SUPPORT_SETTINGS_USE_CASE';
export const UPDATE_NOTIFICATION_SETTINGS_USE_CASE = 'UPDATE_NOTIFICATION_SETTINGS_USE_CASE';

export interface IGetSystemSettingsSnapshotUseCase {
  execute(): Promise<SystemSettingsSnapshot>;
}

export interface IGetAdminSettingsUseCase {
  execute(): Promise<AdminSystemSettingsResponseDto>;
}

export interface IGetPublicSettingsUseCase {
  execute(): Promise<PublicSettingsResponseDto>;
}

export interface IUpdateGeneralSettingsUseCase {
  execute(dto: UpdateGeneralSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}

export interface IUpdateAuthSettingsUseCase {
  execute(dto: UpdateAuthSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}

export interface IUpdateMonetizationSettingsUseCase {
  execute(dto: UpdateMonetizationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}

export interface IUpdateAiFeaturesSettingsUseCase {
  execute(dto: UpdateAiFeaturesSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}

export interface IUpdateModerationSettingsUseCase {
  execute(dto: UpdateModerationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}

export interface IUpdateSupportSettingsUseCase {
  execute(dto: UpdateSupportSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}

export interface IUpdateNotificationSettingsUseCase {
  execute(dto: UpdateNotificationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto>;
}
