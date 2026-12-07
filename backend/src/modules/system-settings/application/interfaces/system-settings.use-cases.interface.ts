import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';
import {
  AdminSystemSettingsResponseDto,
  PublicSettingsResponseDto,
} from '../dtos/system-settings-response.dto';
import { UpdateSystemSettingsCommand } from './system-settings-commands.types';

export const GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE =
  'GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE';
export const GET_ADMIN_SETTINGS_USE_CASE = 'GET_ADMIN_SETTINGS_USE_CASE';
export const GET_PUBLIC_SETTINGS_USE_CASE = 'GET_PUBLIC_SETTINGS_USE_CASE';
export const UPDATE_SYSTEM_SETTINGS_SECTION_USE_CASE =
  'UPDATE_SYSTEM_SETTINGS_SECTION_USE_CASE';

export interface IGetSystemSettingsSnapshotUseCase {
  execute(): Promise<SystemSettingsSnapshot>;
}

export interface IGetAdminSettingsUseCase {
  execute(): Promise<AdminSystemSettingsResponseDto>;
}

export interface IGetPublicSettingsUseCase {
  execute(): Promise<PublicSettingsResponseDto>;
}

export interface IUpdateSystemSettingsSectionUseCase {
  execute(
    command: UpdateSystemSettingsCommand,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
}
