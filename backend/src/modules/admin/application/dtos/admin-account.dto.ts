import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsStrongPassword, MaxLength, MinLength } from 'class-validator';
import { Match } from '../../../../shared/application/validation/match.decorator';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { AdminStatus } from '../../domain/enums/admin.enums';

export interface AdminAccountProfileDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  status: AdminStatus;
  isAvailableForSupport: boolean;
  profilePhotoUrl: string | null;
  lastLoginAt: Date | null;
}

export interface AdminSessionItemDto {
  sessionId: string;
  deviceInfo: string;
  ipAddress: string;
  lastActive: Date;
  createdAt: Date;
  isCurrent: boolean;
}

export class UpdateAdminProfileDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(ADMIN_POLICY.FULL_NAME_MIN_LENGTH)
  @MaxLength(ADMIN_POLICY.FULL_NAME_MAX_LENGTH)
  fullName!: string;
}

export class ChangeAdminPasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(ADMIN_POLICY.PASSWORD_MAX_LENGTH)
  @IsStrongPassword()
  newPassword!: string;

  @IsString()
  @IsNotEmpty()
  @Match('newPassword')
  confirmPassword!: string;

  @IsOptional()
  @IsBoolean()
  revokeOtherSessions?: boolean;
}

export class ToggleSupportAvailabilityDto {
  @IsBoolean()
  isAvailable!: boolean;
}
