import { Inject, Injectable, Optional } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_AUDIT_DATE_VALIDATION,
  ADMIN_AUDIT_ERROR_MESSAGES,
  ADMIN_AUDIT_QUERY_LIMITS,
  ADMIN_AUDIT_SYSTEM_ACTOR,
} from '../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import {
  ADMIN_AUDIT_LOG_REPOSITORY,
  IAdminAuditLogRepository,
} from '../../domain/interfaces/admin-audit-log-repository.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { GetAdminAuditLogsQueryDto, PaginatedAdminAuditLogsResponseDto } from '../dtos/admin-audit-log.dto';
import { IGetAdminAuditLogsUseCase } from '../interfaces/admin-audit.use-cases.interface';
import { AdminAuditDtoMapper } from '../mappers/admin-audit-dto.mapper';
import { AdminDtoMapper } from '../mappers/admin-dto.mapper';

function parseStrictIsoDate(rawValue: string | undefined, errorMessage: string): Date | undefined {
  if (rawValue === undefined) {
    return undefined;
  }
  const trimmed = rawValue.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  const match = ADMIN_AUDIT_DATE_VALIDATION.ISO_DATE_OR_DATETIME_REGEX.exec(trimmed);
  if (!match) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, errorMessage);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < ADMIN_AUDIT_DATE_VALIDATION.MIN_MONTH || month > ADMIN_AUDIT_DATE_VALIDATION.MAX_MONTH) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, errorMessage);
  }

  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, errorMessage);
  }

  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6]);
    if (
      hour > ADMIN_AUDIT_DATE_VALIDATION.MAX_HOUR ||
      minute > ADMIN_AUDIT_DATE_VALIDATION.MAX_MINUTE_OR_SECOND ||
      second > ADMIN_AUDIT_DATE_VALIDATION.MAX_MINUTE_OR_SECOND
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, errorMessage);
    }
  }

  if (match[9] !== undefined && match[10] !== undefined) {
    const offsetHour = Number(match[9]);
    const offsetMinute = Number(match[10]);
    if (
      offsetHour > ADMIN_AUDIT_DATE_VALIDATION.MAX_HOUR ||
      offsetMinute > ADMIN_AUDIT_DATE_VALIDATION.MAX_MINUTE_OR_SECOND
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, errorMessage);
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, errorMessage);
  }

  return parsed;
}

@Injectable()
export class GetAdminAuditLogsUseCase implements IGetAdminAuditLogsUseCase {
  constructor(
    @Inject(ADMIN_AUDIT_LOG_REPOSITORY) private readonly _auditLogRepository: IAdminAuditLogRepository,
    @Optional()
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository?: Pick<IAdminRepository, 'findByIds'>,
  ) {}

  async execute(query: GetAdminAuditLogsQueryDto): Promise<PaginatedAdminAuditLogsResponseDto> {
    if (
      query.page !== undefined &&
      (!Number.isSafeInteger(query.page) || query.page < ADMIN_AUDIT_QUERY_LIMITS.MIN_PAGE)
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_AUDIT_ERROR_MESSAGES.INVALID_PAGE);
    }

    if (
      query.limit !== undefined &&
      (!Number.isSafeInteger(query.limit) ||
        query.limit < ADMIN_AUDIT_QUERY_LIMITS.MIN_LIMIT ||
        query.limit > ADMIN_AUDIT_QUERY_LIMITS.MAX_LIMIT)
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_AUDIT_ERROR_MESSAGES.INVALID_LIMIT);
    }

    if (query.resourceType !== undefined && !Object.values(AdminAuditResourceType).includes(query.resourceType)) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        ADMIN_AUDIT_ERROR_MESSAGES.INVALID_RESOURCE_TYPE(String(query.resourceType)),
      );
    }

    if (query.action !== undefined && !Object.values(AdminAuditAction).includes(query.action)) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        ADMIN_AUDIT_ERROR_MESSAGES.INVALID_ACTION(String(query.action)),
      );
    }

    const startDate = parseStrictIsoDate(query.startDate, ADMIN_AUDIT_ERROR_MESSAGES.INVALID_START_DATE);
    const endDate = parseStrictIsoDate(query.endDate, ADMIN_AUDIT_ERROR_MESSAGES.INVALID_END_DATE);

    if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_AUDIT_ERROR_MESSAGES.INVALID_DATE_RANGE);
    }

    const resourceId = query.resourceId?.trim() || undefined;
    const adminId = query.adminId?.trim() || undefined;

    const result = await this._auditLogRepository.findAllPaginated({
      page: query.page,
      limit: query.limit,
      resourceType: query.resourceType,
      resourceId,
      action: query.action,
      adminId,
      startDate,
      endDate,
    });

    const response = AdminAuditDtoMapper.toPaginatedResponseDto(result);
    if (!this._adminRepository || response.data.length === 0) {
      return response;
    }

    const adminIdsToEnrich = Array.from(
      new Set(
        response.data
          .filter((row) => row.adminId !== ADMIN_AUDIT_SYSTEM_ACTOR.ADMIN_ID && (!row.adminName || !row.adminEmail))
          .map((row) => row.adminId),
      ),
    );
    if (adminIdsToEnrich.length === 0) {
      return response;
    }

    const admins = await this._adminRepository.findByIds(adminIdsToEnrich);
    const actorById = AdminDtoMapper.toActorSummaryMap(admins);
    return AdminAuditDtoMapper.enrichPaginatedResponseDto(response, actorById);
  }
}
