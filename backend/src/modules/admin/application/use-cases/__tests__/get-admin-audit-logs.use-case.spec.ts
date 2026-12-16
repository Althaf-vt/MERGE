import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminAuditLog } from '../../../domain/entities/admin-audit-log.entity';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import { IAdminAuditLogRepository } from '../../../domain/interfaces/admin-audit-log-repository.interface';
import { GetAdminAuditLogsQueryDto, GetScenarioActivityHistoryQueryDto } from '../../dtos/admin-audit-log.dto';
import { GetAdminAuditLogsUseCase } from '../get-admin-audit-logs.use-case';

describe('GetAdminAuditLogsUseCase & GetAdminAuditLogsQueryDto', () => {
  const validationPipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  });

  let findAllPaginatedMock: jest.Mock;
  let repository: IAdminAuditLogRepository;
  let useCase: GetAdminAuditLogsUseCase;

  beforeEach(() => {
    findAllPaginatedMock = jest.fn().mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 20,
    });
    repository = {
      save: jest.fn(),
      findById: jest.fn(),
      findAllPaginated: findAllPaginatedMock,
      findByResource: jest.fn(),
    };
    useCase = new GetAdminAuditLogsUseCase(repository);
  });

  async function transformQuery(raw: Record<string, unknown>): Promise<GetAdminAuditLogsQueryDto> {
    return (await validationPipe.transform(raw, {
      type: 'query',
      metatype: GetAdminAuditLogsQueryDto,
    })) as GetAdminAuditLogsQueryDto;
  }

  describe('GetAdminAuditLogsQueryDto validation', () => {
    it('accepts omitted optional filters and valid boundary limits', async () => {
      const emptyDto = await transformQuery({});
      expect(emptyDto).toEqual({});

      const minDto = await transformQuery({ page: '1', limit: '1' });
      expect(minDto.page).toBe(1);
      expect(minDto.limit).toBe(1);

      const maxDto = await transformQuery({ page: String(Number.MAX_SAFE_INTEGER), limit: '100' });
      expect(maxDto.page).toBe(Number.MAX_SAFE_INTEGER);
      expect(maxDto.limit).toBe(100);
    });

    it('trims optional exact-ID filters and omits blank strings', async () => {
      const dto = await transformQuery({
        resourceId: '  res-123  ',
        adminId: '   ',
        resourceType: '',
      });

      expect(dto.resourceId).toBe('res-123');
      expect(dto.adminId).toBeUndefined();
      expect(dto.resourceType).toBeUndefined();
    });

    it.each([
      { field: 'page', value: '0' },
      { field: 'page', value: '-1' },
      { field: 'page', value: '1.5' },
      { field: 'page', value: '9007199254740992' },
      { field: 'page', value: ['1'] },
      { field: 'limit', value: '0' },
      { field: 'limit', value: '101' },
      { field: 'limit', value: '2.5' },
      { field: 'limit', value: ['10'] },
      { field: 'resourceType', value: 'INVALID_RESOURCE' },
      { field: 'resourceType', value: ['REPORT'] },
      { field: 'action', value: 'INVALID_ACTION' },
      { field: 'action', value: ['REPORT_CLAIMED'] },
      { field: 'resourceId', value: ['res-1', 'res-2'] },
      { field: 'adminId', value: ['admin-1'] },
      { field: 'startDate', value: ['2026-01-01'] },
      { field: 'startDate', value: '2025-02-29' },
      { field: 'endDate', value: '2026-02-29T00:00:00Z' },
    ])('rejects invalid $field value ($value)', async ({ field, value }) => {
      await expect(transformQuery({ [field]: value })).rejects.toThrow(BadRequestException);
    });

    it('preserves GetScenarioActivityHistoryQueryDto contract', async () => {
      const scenarioDto = (await validationPipe.transform(
        { page: '2', limit: '50' },
        { type: 'query', metatype: GetScenarioActivityHistoryQueryDto },
      )) as GetScenarioActivityHistoryQueryDto;

      expect(scenarioDto.page).toBe(2);
      expect(scenarioDto.limit).toBe(50);
    });
  });

  describe('GetAdminAuditLogsUseCase execution', () => {
    it('passes trimmed IDs, enums, and one-sided or equal ISO date ranges with offsets', async () => {
      await useCase.execute({
        page: 1,
        limit: 20,
        resourceType: AdminAuditResourceType.REPORT,
        action: AdminAuditAction.REPORT_CLAIMED,
        resourceId: '  rep-1  ',
        adminId: '   ',
        startDate: '2026-12-16T03:55:28+05:30',
      });

      expect(findAllPaginatedMock).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        resourceType: AdminAuditResourceType.REPORT,
        action: AdminAuditAction.REPORT_CLAIMED,
        resourceId: 'rep-1',
        adminId: undefined,
        startDate: new Date('2026-12-16T03:55:28+05:30'),
        endDate: undefined,
      });

      findAllPaginatedMock.mockClear();

      await useCase.execute({
        endDate: '2024-02-29',
      });
      expect(findAllPaginatedMock).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: undefined,
          endDate: new Date('2024-02-29'),
        }),
      );

      findAllPaginatedMock.mockClear();

      await useCase.execute({
        startDate: '2026-12-16T00:00:00Z',
        endDate: '2026-12-16T05:30:00+05:30',
      });
      expect(findAllPaginatedMock).toHaveBeenCalledTimes(1);
    });

    it.each([
      { name: 'reversed date range', query: { startDate: '2026-12-17', endDate: '2026-12-16' } },
      {
        name: 'reversed offset date range',
        query: { startDate: '2026-12-16T01:00:00Z', endDate: '2026-12-16T05:30:00+05:30' },
      },
      { name: 'invalid leap day', query: { startDate: '2025-02-29' } },
      { name: 'invalid calendar day', query: { endDate: '2026-04-31T00:00:00Z' } },
      { name: 'fractional page', query: { page: 1.5 } },
      { name: 'unsafe page', query: { page: Number.MAX_SAFE_INTEGER + 1 } },
      { name: 'zero limit', query: { limit: 0 } },
      { name: 'limit above cap', query: { limit: 101 } },
    ])('rejects $name before calling Mongo', async ({ query }) => {
      expect.assertions(3);
      try {
        await useCase.execute(query);
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(DomainException);
        if (error instanceof DomainException) {
          expect(error.code).toBe(ErrorCode.VALIDATION_FAILED);
        }
      }
      expect(findAllPaginatedMock).not.toHaveBeenCalled();
    });

    it('enriches missing adminName and adminEmail from admin repository', async () => {
      const adminId = '6aa96505874531a8d4694a88';
      findAllPaginatedMock.mockResolvedValue({
        data: [
          AdminAuditLog.create({
            id: 'audit-1',
            adminId,
            adminEmail: 'merge.inclusive.test1@gmail.com',
            action: AdminAuditAction.SETTINGS_UPDATED,
            resourceType: AdminAuditResourceType.SETTINGS,
            resourceId: 'settings-1',
          }),
        ],
        total: 1,
        page: 1,
        limit: 20,
      });
      const findByIds = jest.fn().mockResolvedValue([
        new AdminAggregate({
          id: adminId,
          email: new EmailVO('merge.inclusive.test1@gmail.com'),
          fullName: 'Ada Lovelace',
          passwordHash: 'hash',
          role: AdminRole.ADMIN,
          permissions: [],
          status: AdminStatus.ACTIVE,
        }),
      ]);

      const enrichedUseCase = new GetAdminAuditLogsUseCase(repository, { findByIds });
      const result = await enrichedUseCase.execute({});

      expect(findByIds).toHaveBeenCalledWith([adminId]);
      expect(result.data[0].adminName).toBe('Ada Lovelace');
      expect(result.data[0].adminEmail).toBe('merge.inclusive.test1@gmail.com');
    });
  });
});
