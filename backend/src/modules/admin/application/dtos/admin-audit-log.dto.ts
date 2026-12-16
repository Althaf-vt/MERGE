import { Transform, Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { ADMIN_AUDIT_QUERY_LIMITS } from '../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';

function parseOptionalQueryInt({ value }: { value: unknown }): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? Number(trimmed) : undefined;
  }
  return value;
}

function trimOptionalQueryString({ value }: { value: unknown }): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return value;
}

export class RecordAdminAuditLogDto {
  supportActivityId?: string;
  createdAt?: Date;
  adminId: string;
  adminEmail?: string;
  adminName?: string;
  action: AdminAuditAction;
  resourceType: AdminAuditResourceType;
  resourceId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export class AdminAuditLogResponseDto {
  id: string;
  adminId: string;
  adminEmail: string | null;
  adminName: string | null;
  action: AdminAuditAction;
  resourceType: AdminAuditResourceType;
  resourceId: string;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export class GetAdminAuditLogsQueryDto {
  @IsOptional()
  @Transform(parseOptionalQueryInt)
  @IsInt()
  @Min(ADMIN_AUDIT_QUERY_LIMITS.MIN_PAGE)
  @Max(ADMIN_AUDIT_QUERY_LIMITS.MAX_PAGE)
  page?: number;

  @IsOptional()
  @Transform(parseOptionalQueryInt)
  @IsInt()
  @Min(ADMIN_AUDIT_QUERY_LIMITS.MIN_LIMIT)
  @Max(ADMIN_AUDIT_QUERY_LIMITS.MAX_LIMIT)
  limit?: number;

  @IsOptional()
  @Transform(trimOptionalQueryString)
  @IsEnum(AdminAuditResourceType)
  resourceType?: AdminAuditResourceType;

  @IsOptional()
  @Transform(trimOptionalQueryString)
  @IsString()
  resourceId?: string;

  @IsOptional()
  @Transform(trimOptionalQueryString)
  @IsEnum(AdminAuditAction)
  action?: AdminAuditAction;

  @IsOptional()
  @Transform(trimOptionalQueryString)
  @IsString()
  adminId?: string;

  @IsOptional()
  @Transform(trimOptionalQueryString)
  @IsDateString({ strict: true })
  startDate?: string;

  @IsOptional()
  @Transform(trimOptionalQueryString)
  @IsDateString({ strict: true })
  endDate?: string;
}

export class GetScenarioActivityHistoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(ADMIN_AUDIT_QUERY_LIMITS.MIN_PAGE)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(ADMIN_AUDIT_QUERY_LIMITS.MIN_LIMIT)
  @Max(ADMIN_AUDIT_QUERY_LIMITS.MAX_LIMIT)
  limit?: number;
}

export class PaginatedAdminAuditLogsResponseDto {
  data: AdminAuditLogResponseDto[];
  total: number;
  page: number;
  limit: number;
}
