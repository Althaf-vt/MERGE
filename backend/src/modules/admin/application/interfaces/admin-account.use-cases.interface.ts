import {
  AdminAccountProfileDto,
  AdminSessionItemDto,
  ChangeAdminPasswordDto,
  ToggleSupportAvailabilityDto,
  UpdateAdminProfileDto,
} from '../dtos/admin-account.dto';

export const GET_OWN_ACCOUNT_USE_CASE = 'GET_OWN_ACCOUNT_USE_CASE';
export const UPDATE_OWN_PROFILE_USE_CASE = 'UPDATE_OWN_PROFILE_USE_CASE';
export const UPLOAD_ADMIN_PHOTO_USE_CASE = 'UPLOAD_ADMIN_PHOTO_USE_CASE';
export const REMOVE_ADMIN_PHOTO_USE_CASE = 'REMOVE_ADMIN_PHOTO_USE_CASE';
export const CHANGE_OWN_PASSWORD_USE_CASE = 'CHANGE_OWN_PASSWORD_USE_CASE';
export const GET_OWN_SESSIONS_USE_CASE = 'GET_OWN_SESSIONS_USE_CASE';
export const REVOKE_OWN_SESSION_USE_CASE = 'REVOKE_OWN_SESSION_USE_CASE';
export const REVOKE_OTHER_OWN_SESSIONS_USE_CASE = 'REVOKE_OTHER_OWN_SESSIONS_USE_CASE';
export const TOGGLE_SUPPORT_AVAILABILITY_USE_CASE = 'TOGGLE_SUPPORT_AVAILABILITY_USE_CASE';

export interface IGetOwnAccountUseCase {
  execute(adminId: string): Promise<AdminAccountProfileDto>;
}

export interface IUpdateOwnProfileUseCase {
  execute(adminId: string, dto: UpdateAdminProfileDto): Promise<AdminAccountProfileDto>;
}

export interface IUploadAdminPhotoUseCase {
  execute(adminId: string, fileBuffer: Buffer): Promise<AdminAccountProfileDto>;
}

export interface IRemoveAdminPhotoUseCase {
  execute(adminId: string): Promise<AdminAccountProfileDto>;
}

export interface IChangeOwnPasswordUseCase {
  execute(adminId: string, currentSessionId: string | undefined, dto: ChangeAdminPasswordDto): Promise<void>;
}

export interface IGetOwnSessionsUseCase {
  execute(adminId: string, currentSessionId: string | undefined): Promise<AdminSessionItemDto[]>;
}

export interface IRevokeOwnSessionUseCase {
  execute(adminId: string, targetSessionId: string, currentSessionId: string | undefined): Promise<void>;
}

export interface IRevokeOtherOwnSessionsUseCase {
  execute(adminId: string, currentSessionId: string | undefined): Promise<void>;
}

export interface IToggleSupportAvailabilityUseCase {
  execute(adminId: string, dto: ToggleSupportAvailabilityDto): Promise<AdminAccountProfileDto>;
}
