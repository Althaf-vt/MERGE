import { Connection, Model, Types } from 'mongoose';
import { Report } from '../../../domain/entities/report.entity';
import {
  ReportClaimStatus,
  ReporterTrustTier,
  ReportReason,
  ReportSanctionAction,
  ReportSource,
  ReportStatus,
} from '../../../domain/enums/report.enums';
import { ReportPersistenceMapper } from '../mappers/report-persistence.mapper';
import { MongoReportRepository } from '../repositories/mongo-report.repository';
import { ReportDocument } from '../schemas/report.schema';

describe('ReportPersistenceMapper & MongoReportRepository', () => {
  const baseDate = new Date('2026-12-14T10:00:00.000Z');

  it('round-trips Report domain entity through ReportPersistenceMapper', () => {
    const objectId = new Types.ObjectId();
    const report = Report.create({
      id: objectId.toHexString(),
      reportCode: 'MRG-RPT-2001',
      reporterId: 'user-1',
      reportedUserId: 'user-2',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 0,
      now: baseDate,
    });

    const writePayload = ReportPersistenceMapper.toPersistence(report);
    const reconstituted = ReportPersistenceMapper.toDomain({
      ...writePayload,
      _id: objectId,
      createdAt: baseDate,
      updatedAt: baseDate,
    });

    expect(reconstituted.id).toBe(objectId.toHexString());
    expect(reconstituted.reportCode).toBe('MRG-RPT-2001');
    expect(reconstituted.status).toBe(ReportStatus.PENDING);
    expect(reconstituted.claimDetails.status).toBe(ReportClaimStatus.UNCLAIMED);
  });

  it('uses atomic UNCLAIMED filter in claimAtomically', async () => {
    const reportId = new Types.ObjectId();
    const execMock = jest.fn().mockResolvedValue(null);
    const leanMock = jest.fn().mockReturnValue({ exec: execMock });
    const findOneAndUpdateMock = jest.fn().mockReturnValue({ lean: leanMock });

    const model = { findOneAndUpdate: findOneAndUpdateMock } as unknown as Model<ReportDocument>;
    const connection = {} as unknown as Connection;

    const repo = new MongoReportRepository(model, connection);
    const result = await repo.claimAtomically(reportId.toHexString(), 'admin-1', baseDate);

    expect(result).toBeNull();
    expect(findOneAndUpdateMock).toHaveBeenCalledTimes(1);
    const [filterArg, updateArg, optionsArg] = findOneAndUpdateMock.mock.calls[0] as [
      Record<string, unknown>,
      { $set: Record<string, unknown>; $inc: Record<string, number> },
      Record<string, unknown>,
    ];
    expect(filterArg).toMatchObject({
      status: ReportStatus.PENDING,
      'claimDetails.status': ReportClaimStatus.UNCLAIMED,
    });
    expect(updateArg.$set).toMatchObject({
      'claimDetails.status': ReportClaimStatus.CLAIMED,
      'claimDetails.claimedByAdminId': 'admin-1',
    });
    expect(optionsArg).toEqual({ new: true });
  });

  it('executes saveResolutionWithBulkClose inside ClientSession filtering only UNCLAIMED PENDING siblings', async () => {
    const primaryId = new Types.ObjectId();
    const siblingId = new Types.ObjectId();
    const endSessionMock = jest.fn().mockResolvedValue(undefined);
    const withTransactionMock = jest.fn(async (fn: () => Promise<void>) => {
      await fn();
    });

    const primaryReport = Report.create({
      id: primaryId.toHexString(),
      reportCode: 'MRG-RPT-2002',
      reporterId: 'user-1',
      reportedUserId: 'user-target',
      source: ReportSource.PROFILE,
      reason: ReportReason.HARASSMENT_OR_HATE,
      reporterTrustTier: ReporterTrustTier.NORMAL,
      distinctOpenReporterCount: 1,
      now: baseDate,
    });
    primaryReport.claim('admin-1', baseDate);
    primaryReport.resolveWithSanction('admin-1', ReportSanctionAction.WARN, 'Formal warning issued', baseDate);

    const findOneAndUpdateMock = jest.fn().mockReturnValue({
      lean: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          ...ReportPersistenceMapper.toPersistence(primaryReport),
          _id: primaryId,
          createdAt: baseDate,
          updatedAt: baseDate,
        }),
      }),
    });

    const findMock = jest.fn().mockReturnValue({
      session: jest.fn().mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([{ _id: siblingId }]),
        }),
      }),
    });

    const updateManyMock = jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    });

    const model = {
      findOneAndUpdate: findOneAndUpdateMock,
      find: findMock,
      updateMany: updateManyMock,
    } as unknown as Model<ReportDocument>;

    const connection = {
      startSession: jest.fn().mockResolvedValue({
        withTransaction: withTransactionMock,
        endSession: endSessionMock,
      }),
    } as unknown as Connection;

    const repo = new MongoReportRepository(model, connection);
    const res = await repo.saveResolutionWithBulkClose({
      report: primaryReport.toJSON(),
      expectedVersion: 2,
      relatedReportIdsToClose: [siblingId.toHexString()],
      resolvedByAdminId: 'admin-1',
      actionTaken: ReportSanctionAction.WARN,
      moderationNote: 'Formal warning issued',
      now: baseDate,
    });

    expect(res.resolvedReportId).toBe(primaryId.toHexString());
    expect(res.bulkClosedReportIds).toEqual([siblingId.toHexString()]);
    expect(findMock).toHaveBeenCalledWith(
      expect.objectContaining({
        reportedUserId: 'user-target',
        status: ReportStatus.PENDING,
        'claimDetails.status': ReportClaimStatus.UNCLAIMED,
      }),
      { _id: 1 },
    );
    expect(endSessionMock).toHaveBeenCalledTimes(1);
  });
});
