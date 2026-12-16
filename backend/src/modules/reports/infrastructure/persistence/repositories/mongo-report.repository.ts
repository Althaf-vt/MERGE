import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { REPORT_ERROR_MESSAGES } from '../../../domain/constants/report-error-messages.constant';
import { REPORT_PAGINATION_DEFAULTS } from '../../../domain/constants/report.constants';
import { Report } from '../../../domain/entities/report.entity';
import { ReportClaimStatus, ReportStatus } from '../../../domain/enums/report.enums';
import {
  IReportRepository,
  ReportsDashboardMetricsSnapshot,
} from '../../../domain/interfaces/report-repository.interface';
import {
  AppendReportEvidenceParams,
  ReportQueuePageQuery,
  ReportQueuePageResult,
  ResolveAndBulkCloseReportsParams,
  ResolveAndBulkCloseReportsResult,
  UpdateReportAiTriageParams,
} from '../../../domain/interfaces/report.types';
import { ReportPersistenceRecord } from '../interfaces/report-persistence.types';
import { ReportPersistenceMapper } from '../mappers/report-persistence.mapper';
import { ReportDocument, ReportSchemaClass } from '../schemas/report.schema';

interface OpenReportCountAggregateRow {
  readonly _id: string;
  readonly count: number;
}

@Injectable()
export class MongoReportRepository implements IReportRepository {
  constructor(
    @InjectModel(ReportSchemaClass.name)
    private readonly reportModel: Model<ReportDocument>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  public async create(report: Report): Promise<Report> {
    const payload = ReportPersistenceMapper.toPersistence(report);
    const created = await this.reportModel.create(payload);
    return ReportPersistenceMapper.toDomain(created.toObject<ReportPersistenceRecord>());
  }

  public async findById(reportId: string): Promise<Report | null> {
    if (!Types.ObjectId.isValid(reportId)) {
      return null;
    }

    const doc = await this.reportModel.findById(reportId).lean<ReportPersistenceRecord>().exec();
    return doc ? ReportPersistenceMapper.toDomain(doc) : null;
  }

  public async findPendingByReporterAndTarget(reporterId: string, reportedUserId: string): Promise<Report | null> {
    const doc = await this.reportModel
      .findOne({
        reporterId,
        reportedUserId,
        status: ReportStatus.PENDING,
      })
      .sort({ createdAt: -1 })
      .lean<ReportPersistenceRecord>()
      .exec();

    return doc ? ReportPersistenceMapper.toDomain(doc) : null;
  }

  public async appendEvidenceAtomically(params: AppendReportEvidenceParams): Promise<Report | null> {
    if (!Types.ObjectId.isValid(params.reportId)) {
      return null;
    }

    const updated = await this.reportModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(params.reportId),
          status: ReportStatus.PENDING,
          'claimDetails.status': ReportClaimStatus.UNCLAIMED,
          version: params.expectedVersion,
        },
        {
          $push: {
            evidenceEntries: {
              $each: params.newEntries.map((entry) => ({ ...entry })),
            },
          },
          $set: {
            severityRank: params.nextSeverityRank,
            queuePriorityScore: params.nextQueuePriorityScore,
            updatedAt: params.now,
          },
          $inc: { version: 1 },
        },
        { new: true },
      )
      .lean<ReportPersistenceRecord>()
      .exec();

    return updated ? ReportPersistenceMapper.toDomain(updated) : null;
  }

  public async claimAtomically(
    reportId: string,
    adminId: string,
    now: Date,
    claimExpiresAt: Date | null = null,
  ): Promise<Report | null> {
    if (!Types.ObjectId.isValid(reportId)) {
      return null;
    }

    const updated = await this.reportModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(reportId),
          status: ReportStatus.PENDING,
          'claimDetails.status': ReportClaimStatus.UNCLAIMED,
        },
        {
          $set: {
            'claimDetails.status': ReportClaimStatus.CLAIMED,
            'claimDetails.claimedByAdminId': adminId,
            'claimDetails.claimedAt': now,
            'claimDetails.claimExpiresAt': claimExpiresAt,
            updatedAt: now,
          },
          $inc: { version: 1 },
        },
        { new: true },
      )
      .lean<ReportPersistenceRecord>()
      .exec();

    return updated ? ReportPersistenceMapper.toDomain(updated) : null;
  }

  public async releaseClaimAtomically(
    reportId: string,
    adminId: string,
    isSuperAdmin: boolean,
    now: Date,
  ): Promise<Report | null> {
    if (!Types.ObjectId.isValid(reportId)) {
      return null;
    }

    const filter: Record<string, unknown> = {
      _id: new Types.ObjectId(reportId),
      status: ReportStatus.PENDING,
      'claimDetails.status': ReportClaimStatus.CLAIMED,
    };

    if (!isSuperAdmin) {
      filter['claimDetails.claimedByAdminId'] = adminId;
    }

    const updated = await this.reportModel
      .findOneAndUpdate(
        filter,
        {
          $set: {
            'claimDetails.status': ReportClaimStatus.UNCLAIMED,
            'claimDetails.claimedByAdminId': null,
            'claimDetails.claimedAt': null,
            'claimDetails.claimExpiresAt': null,
            updatedAt: now,
          },
          $inc: { version: 1 },
        },
        { new: true },
      )
      .lean<ReportPersistenceRecord>()
      .exec();

    return updated ? ReportPersistenceMapper.toDomain(updated) : null;
  }

  public async takeoverClaimAtomically(
    reportId: string,
    superAdminId: string,
    expectedVersion: number,
    now: Date,
    claimExpiresAt: Date | null = null,
  ): Promise<Report | null> {
    if (!Types.ObjectId.isValid(reportId)) {
      return null;
    }

    const updated = await this.reportModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(reportId),
          status: ReportStatus.PENDING,
          version: expectedVersion,
        },
        {
          $set: {
            'claimDetails.status': ReportClaimStatus.CLAIMED,
            'claimDetails.claimedByAdminId': superAdminId,
            'claimDetails.claimedAt': now,
            'claimDetails.claimExpiresAt': claimExpiresAt,
            updatedAt: now,
          },
          $inc: { version: 1 },
        },
        { new: true },
      )
      .lean<ReportPersistenceRecord>()
      .exec();

    return updated ? ReportPersistenceMapper.toDomain(updated) : null;
  }

  public async saveResolutionWithBulkClose(
    params: ResolveAndBulkCloseReportsParams,
  ): Promise<ResolveAndBulkCloseReportsResult> {
    if (!Types.ObjectId.isValid(params.report.id)) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, REPORT_ERROR_MESSAGES.REPORT_NOT_FOUND);
    }

    const session = await this.connection.startSession();
    let bulkClosedReportIds: string[] = [];

    try {
      await session.withTransaction(async () => {
        const resolvedPrimary = await this.reportModel
          .findOneAndUpdate(
            {
              _id: new Types.ObjectId(params.report.id),
              status: ReportStatus.PENDING,
              'claimDetails.status': ReportClaimStatus.CLAIMED,
              'claimDetails.claimedByAdminId': params.resolvedByAdminId,
              version: params.expectedVersion,
            },
            {
              $set: {
                status: params.report.status,
                claimDetails: params.report.claimDetails,
                resolution: params.report.resolution,
                updatedAt: params.now,
              },
              $inc: { version: 1 },
            },
            { session, new: true },
          )
          .lean<ReportPersistenceRecord>()
          .exec();

        if (!resolvedPrimary) {
          throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.REPORT_VERSION_CONFLICT);
        }

        const candidateIds = params.relatedReportIdsToClose
          .filter((id) => id !== params.report.id && Types.ObjectId.isValid(id))
          .map((id) => new Types.ObjectId(id));

        if (candidateIds.length > 0) {
          const bulkFilter: Record<string, unknown> = {
            _id: { $in: candidateIds },
            reportedUserId: params.report.reportedUserId,
            status: ReportStatus.PENDING,
            'claimDetails.status': ReportClaimStatus.UNCLAIMED,
          };

          const matchingDocs = await this.reportModel
            .find(bulkFilter, { _id: 1 })
            .session(session)
            .lean<Array<{ _id: Types.ObjectId }>>()
            .exec();

          bulkClosedReportIds = matchingDocs.map((doc) => doc._id.toHexString());

          if (matchingDocs.length > 0) {
            await this.reportModel
              .updateMany(
                {
                  ...bulkFilter,
                  _id: { $in: matchingDocs.map((doc) => doc._id) },
                },
                {
                  $set: {
                    status: ReportStatus.BULK_RESOLVED,
                    'claimDetails.status': ReportClaimStatus.RESOLVED,
                    'claimDetails.claimedByAdminId': null,
                    'claimDetails.claimedAt': null,
                    'claimDetails.claimExpiresAt': null,
                    resolution: {
                      actionTaken: params.actionTaken,
                      moderationNote: params.moderationNote,
                      resolvedByAdminId: params.resolvedByAdminId,
                      resolvedAt: params.now,
                      parentResolutionReportId: params.report.id,
                    },
                    updatedAt: params.now,
                  },
                  $inc: { version: 1 },
                },
                { session },
              )
              .exec();
          }
        }
      });
    } finally {
      await session.endSession();
    }

    return {
      resolvedReportId: params.report.id,
      bulkClosedReportIds,
    };
  }

  public async updateAiTriageAtomically(params: UpdateReportAiTriageParams): Promise<Report | null> {
    if (!Types.ObjectId.isValid(params.reportId)) {
      return null;
    }

    const updated = await this.reportModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(params.reportId),
          status: ReportStatus.PENDING,
        },
        {
          $set: {
            aiSignal: params.aiSignal,
            severityRank: params.nextSeverityRank,
            queuePriorityScore: params.nextQueuePriorityScore,
            updatedAt: params.now,
          },
          $inc: { version: 1 },
        },
        { new: true },
      )
      .lean<ReportPersistenceRecord>()
      .exec();

    return updated ? ReportPersistenceMapper.toDomain(updated) : null;
  }

  public async countDistinctOpenReporters(reportedUserId: string): Promise<number> {
    const distinctReporters = await this.reportModel
      .distinct('reporterId', {
        reportedUserId,
        status: ReportStatus.PENDING,
      })
      .exec();

    return distinctReporters.length;
  }

  public async countFalseReportsByReporter(reporterId: string): Promise<number> {
    return this.reportModel
      .countDocuments({
        reporterId,
        status: ReportStatus.DISMISSED_FALSE_OR_ABUSIVE,
      })
      .exec();
  }

  public async countReportsByReporterSince(reporterId: string, since: Date): Promise<number> {
    return this.reportModel
      .countDocuments({
        reporterId,
        createdAt: { $gte: since },
      })
      .exec();
  }

  public async countOpenReportsByTargetIds(
    reportedUserIds: readonly string[],
  ): Promise<Readonly<Record<string, number>>> {
    if (reportedUserIds.length === 0) {
      return {};
    }

    const rows = await this.reportModel
      .aggregate<OpenReportCountAggregateRow>([
        {
          $match: {
            reportedUserId: { $in: [...reportedUserIds] },
            status: ReportStatus.PENDING,
          },
        },
        {
          $group: {
            _id: '$reportedUserId',
            count: { $sum: 1 },
          },
        },
      ])
      .exec();

    const counts: Record<string, number> = {};
    for (const row of rows) {
      counts[row._id] = row.count;
    }
    return counts;
  }

  public async findQueuePage(query: ReportQueuePageQuery): Promise<ReportQueuePageResult<Report>> {
    const page = Math.max(REPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE, query.page);
    const limit = Math.min(
      Math.max(REPORT_PAGINATION_DEFAULTS.MIN_LIMIT, query.limit),
      REPORT_PAGINATION_DEFAULTS.MAX_LIMIT,
    );
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.claimStatus) {
      filter['claimDetails.status'] = query.claimStatus;
    }
    if (query.severityRank) {
      filter.severityRank = query.severityRank;
    }
    if (query.source) {
      filter.source = query.source;
    }
    if (query.claimedByAdminId) {
      filter['claimDetails.claimedByAdminId'] = query.claimedByAdminId;
    }

    const [docs, total] = await Promise.all([
      this.reportModel
        .find(filter)
        .sort({ queuePriorityScore: -1, createdAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean<ReportPersistenceRecord[]>()
        .exec(),
      this.reportModel.countDocuments(filter).exec(),
    ]);

    return {
      items: ReportPersistenceMapper.toDomainList(docs),
      page,
      limit,
      total,
      totalPages: Math.max(REPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE, Math.ceil(total / limit)),
    };
  }

  public async findOtherOpenReports(reportedUserId: string, excludeReportId: string): Promise<Report[]> {
    const filter: Record<string, unknown> = {
      reportedUserId,
      status: ReportStatus.PENDING,
    };
    if (Types.ObjectId.isValid(excludeReportId)) {
      filter._id = { $ne: new Types.ObjectId(excludeReportId) };
    }

    const docs = await this.reportModel.find(filter).sort({ createdAt: -1 }).lean<ReportPersistenceRecord[]>().exec();
    return ReportPersistenceMapper.toDomainList(docs);
  }

  public async findPastReportHistory(reportedUserId: string, excludeReportId: string): Promise<Report[]> {
    const filter: Record<string, unknown> = {
      reportedUserId,
      status: { $ne: ReportStatus.PENDING },
    };
    if (Types.ObjectId.isValid(excludeReportId)) {
      filter._id = { $ne: new Types.ObjectId(excludeReportId) };
    }

    const docs = await this.reportModel.find(filter).sort({ createdAt: -1 }).lean<ReportPersistenceRecord[]>().exec();
    return ReportPersistenceMapper.toDomainList(docs);
  }

  public async findUserActivityReports(userId: string, limit: number): Promise<Report[]> {
    const docs = await this.reportModel
      .find({ $or: [{ reporterId: userId }, { reportedUserId: userId }] })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<ReportPersistenceRecord[]>()
      .exec();
    return ReportPersistenceMapper.toDomainList(docs);
  }

  public async getDashboardMetrics(): Promise<ReportsDashboardMetricsSnapshot> {
    const [openReports, claimedReports, resolvedReports] = await Promise.all([
      this.reportModel.countDocuments({ status: ReportStatus.PENDING }).exec(),
      this.reportModel
        .countDocuments({
          status: ReportStatus.PENDING,
          'claimDetails.status': ReportClaimStatus.CLAIMED,
        })
        .exec(),
      this.reportModel.countDocuments({ status: { $ne: ReportStatus.PENDING } }).exec(),
    ]);

    return {
      openReports,
      claimedReports,
      resolvedReports,
    };
  }
}
