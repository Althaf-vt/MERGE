import { Model, Types } from 'mongoose';
import { AdminAuditLog } from '../../../domain/entities/admin-audit-log.entity';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminAuditLogDocument, AdminAuditLogSchema } from '../admin-audit-log.schema';
import { AdminAuditLogRepository } from '../mongo-admin-audit-log.repository';

describe('AdminAuditLogRepository & AdminAuditLogSchema', () => {
  function createDoc(overrides: Partial<Record<string, unknown>> = {}): AdminAuditLogDocument {
    return {
      _id: new Types.ObjectId(),
      adminId: 'admin-1',
      adminEmail: 'admin@merge.test',
      adminName: 'Admin One',
      action: AdminAuditAction.REPORT_CLAIMED,
      resourceType: AdminAuditResourceType.REPORT,
      resourceId: 'rep-1',
      details: null,
      ipAddress: null,
      userAgent: null,
      createdAt: new Date('2026-12-16T00:00:00.000Z'),
      ...overrides,
    } as unknown as AdminAuditLogDocument;
  }

  function buildPaginatedModelMock(docs: AdminAuditLogDocument[], total: number) {
    const execFindMock = jest.fn().mockResolvedValue(docs);
    const limitMock = jest.fn().mockReturnValue({ exec: execFindMock });
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    const findMock = jest.fn().mockReturnValue({ sort: sortMock });

    const execCountMock = jest.fn().mockResolvedValue(total);
    const countDocumentsMock = jest.fn().mockReturnValue({ exec: execCountMock });

    const model = {
      find: findMock,
      countDocuments: countDocumentsMock,
    } as unknown as Model<AdminAuditLogDocument>;

    return {
      model,
      findMock,
      sortMock,
      skipMock,
      limitMock,
      countDocumentsMock,
    };
  }

  it('aligns schema indexes with createdAt and _id descending sort', () => {
    const indexes = AdminAuditLogSchema.indexes().map(([fields]) => fields);

    expect(indexes).toEqual(
      expect.arrayContaining([
        { resourceType: 1, resourceId: 1, createdAt: -1, _id: -1 },
        { resourceType: 1, action: 1, createdAt: -1, _id: -1 },
        { action: 1, createdAt: -1, _id: -1 },
        { adminId: 1, createdAt: -1, _id: -1 },
        { createdAt: -1, _id: -1 },
      ]),
    );
  });

  it('ANDs equality filters, applies inclusive date bounds, and keeps find and count predicates identical', async () => {
    const doc = createDoc();
    const { model, findMock, sortMock, skipMock, limitMock, countDocumentsMock } = buildPaginatedModelMock([doc], 1);
    const repository = new AdminAuditLogRepository(model);

    const startDate = new Date('2026-12-15T00:00:00.000Z');
    const endDate = new Date('2026-12-16T23:59:59.999Z');

    const result = await repository.findAllPaginated({
      page: 2,
      limit: 10,
      resourceType: AdminAuditResourceType.REPORT,
      resourceId: 'rep-1',
      action: AdminAuditAction.REPORT_CLAIMED,
      adminId: 'admin-1',
      startDate,
      endDate,
    });

    const expectedQuery = {
      resourceType: AdminAuditResourceType.REPORT,
      resourceId: 'rep-1',
      action: AdminAuditAction.REPORT_CLAIMED,
      adminId: 'admin-1',
      createdAt: {
        $gte: startDate,
        $lte: endDate,
      },
    };

    expect(findMock).toHaveBeenCalledWith(expectedQuery);
    expect(countDocumentsMock).toHaveBeenCalledWith(expectedQuery);
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(skipMock).toHaveBeenCalledWith(10);
    expect(limitMock).toHaveBeenCalledWith(10);
    expect(result.data).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(10);
  });

  it('returns empty data without fabricating results when offset is beyond total or store is empty', async () => {
    const { model, skipMock, limitMock } = buildPaginatedModelMock([], 3);
    const repository = new AdminAuditLogRepository(model);

    const result = await repository.findAllPaginated({ page: 5, limit: 20 });

    expect(skipMock).toHaveBeenCalledWith(80);
    expect(limitMock).toHaveBeenCalledWith(20);
    expect(result).toEqual({
      data: [],
      total: 3,
      page: 5,
      limit: 20,
    });
  });

  it('preserves findByResource behavior with deterministic sort', async () => {
    const doc1 = createDoc({ _id: new Types.ObjectId() });
    const doc2 = createDoc({ _id: new Types.ObjectId() });
    const { model, findMock, sortMock, skipMock, limitMock } = buildPaginatedModelMock([doc1, doc2], 2);
    const repository = new AdminAuditLogRepository(model);

    const result = await repository.findByResource(AdminAuditResourceType.SCENARIO, 'sc-1');

    expect(findMock).toHaveBeenCalledWith({
      resourceType: AdminAuditResourceType.SCENARIO,
      resourceId: 'sc-1',
    });
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(skipMock).toHaveBeenCalledWith(0);
    expect(limitMock).toHaveBeenCalledWith(20);
    expect(result.data).toHaveLength(2);
    expect(result.total).toBe(2);
  });

  it('preserves sparse upsert by supportActivityId on save', async () => {
    const persistedDoc = createDoc({
      supportActivityId: 'act-123',
      action: AdminAuditAction.SUPPORT_TICKET_ASSIGNED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: 'ticket-1',
    });
    const execMock = jest.fn().mockResolvedValue(persistedDoc);
    const orFailMock = jest.fn().mockReturnValue({ exec: execMock });
    const findOneAndUpdateMock = jest.fn().mockReturnValue({ orFail: orFailMock });

    const model = { findOneAndUpdate: findOneAndUpdateMock } as unknown as Model<AdminAuditLogDocument>;
    const repository = new AdminAuditLogRepository(model);

    const log = AdminAuditLog.create({
      supportActivityId: 'act-123',
      adminId: 'admin-1',
      action: AdminAuditAction.SUPPORT_TICKET_ASSIGNED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: 'ticket-1',
    });

    const saved = await repository.save(log);

    expect(findOneAndUpdateMock).toHaveBeenCalledTimes(1);
    const [filterArg, updateArg, optionsArg] = findOneAndUpdateMock.mock.calls[0] as [
      Record<string, unknown>,
      { $setOnInsert: Record<string, unknown> },
      Record<string, unknown>,
    ];
    expect(filterArg).toEqual({ supportActivityId: 'act-123' });
    expect(updateArg.$setOnInsert).toMatchObject({
      action: AdminAuditAction.SUPPORT_TICKET_ASSIGNED,
      resourceId: 'ticket-1',
    });
    expect(optionsArg).toEqual({
      upsert: true,
      returnDocument: 'after',
      timestamps: false,
    });
    expect(saved.supportActivityId).toBe('act-123');
  });
});
