import { Injectable } from '@nestjs/common';
import {
  DailyCountSnapshot,
  IUserRepository,
  KycHeatmapDaySnapshot,
  PaginatedResult,
  UserDashboardDateRangeFilter,
  UserDashboardMetricsSnapshot,
  UserFilters,
} from '../../domain/interfaces/user-repository.interface';
import { USER_DASHBOARD_METRICS_POLICY } from '../../domain/constants/user-dashboard-metrics.constants';
import { InjectModel } from '@nestjs/mongoose';
import { UserAggregate } from '../../domain/entities/user.entity';
import { UserPersistenceMapper } from './mappers/user-persistence.mapper';
import { User, UserDocument } from './user.schema';
import { Model, Types } from 'mongoose';
import { UserKyc } from '../../domain/entities/kyc-verification.entity';
import { LivenessEvaluationRecord } from '../../domain/interfaces/kyc-verification.types';
import { BaseRepository } from '../../../../shared/infrastructure/persistence/base-mongo.repository';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserStatus, VerificationStatus } from '../../domain/enums/user.enums';

@Injectable()
export class UserRepository extends BaseRepository<UserAggregate, UserDocument> implements IUserRepository {
  constructor(@InjectModel(User.name) model: Model<UserDocument>, eventEmitter: EventEmitter2) {
    super(model, eventEmitter);
  }

  protected toDomain(document: UserDocument): UserAggregate {
    return UserPersistenceMapper.toDomain(document);
  }

  protected toPersistence(entity: UserAggregate): Record<string, unknown> {
    return UserPersistenceMapper.toPersistence(entity);
  }

  async findByEmail(email: string): Promise<UserAggregate | null> {
    const document = await this._model.findOne({ email }).exec();
    if (!document) return null;
    return UserPersistenceMapper.toDomain(document);
  }

  async findByDocumentHash(documentHash: string): Promise<UserKyc | null> {
    const document = await this._model
      .findOne({
        'kycVerification.hashedDocumentNumber': documentHash,
      })
      .exec();
    if (!document) return null;

    const userAggregate = UserPersistenceMapper.toDomain(document);
    return userAggregate.kycVerification || null;
  }

  async findByIds(ids: string[]): Promise<UserAggregate[]> {
    const validIds = (ids || []).filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) return [];
    const documents = await this._model.find({ _id: { $in: validIds } }).exec();
    return UserPersistenceMapper.toDomainList(documents);
  }

  async addLivenessResult(userId: string, record: LivenessEvaluationRecord): Promise<void> {
    await this._model
      .updateOne(
        { _id: userId },
        {
          $push: {
            'kycVerification.livenessResults': record,
          },
        },
      )
      .exec();
  }

  async saveLivenessUpdate(user: UserAggregate, record: LivenessEvaluationRecord): Promise<void> {
    if (!user.id) return;

    await this._model
      .updateOne(
        { _id: user.id },
        {
          $push: {
            'kycVerification.livenessResults': record,
          },
        },
      )
      .exec();

    // Preserves aggregate cohesiveness by dispatching any domain events generated during the check
    await this.dispatchEvents(user);
  }

  async findAllPaginated(filters: UserFilters): Promise<PaginatedResult<UserAggregate>> {
    const query: Record<string, unknown> = {};

    if (filters.search) {
      const escapedSearch = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = { $regex: escapedSearch, $options: 'i' };
      query['$or'] = [
        { email: searchRegex },
        { 'kycVerification.legalName': searchRegex },
        { 'profile.displayName': searchRegex },
      ];
    }
    if (filters.status) {
      query['accountStatus'] = filters.status;
    }

    const skip = (filters.page - 1) * filters.limit;
    const [documents, total] = await Promise.all([
      this._model.find(query).skip(skip).limit(filters.limit).exec(),
      this._model.countDocuments(query).exec(),
    ]);

    return {
      data: UserPersistenceMapper.toDomainList(documents),
      total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  private buildLumenEligibilityFilter(activeSince: Date): Record<string, unknown> {
    return {
      accountStatus: UserStatus.ACTIVE,
      'kycVerification.verificationStatus': VerificationStatus.APPROVED,
      castingDirectorCompleted: true,
      lumenEnabled: true,
      lastLogin: { $gte: activeSince },
    };
  }

  async findEligibleLumenUsers(activeSince: Date): Promise<UserAggregate[]> {
    const documents = await this._model.find(this.buildLumenEligibilityFilter(activeSince)).exec();
    return UserPersistenceMapper.toDomainList(documents);
  }

  async findUserIdsScheduledForLumenHour(utcHour: number, activeSince: Date): Promise<string[]> {
    const query = {
      ...this.buildLumenEligibilityFilter(activeSince),
      dailyMatchHours: utcHour,
    };
    const documents = await this._model.find(query, { _id: 1 }).lean().exec();
    return documents.map((doc) => doc._id.toString());
  }

  async updateLumenSchedule(
    userId: string,
    dailyMatchHours: number[],
    resetLocalDate?: string | null,
    resetDailyCounter?: boolean,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;

    const updateFields: Record<string, unknown> = {
      dailyMatchHours,
    };

    if (resetLocalDate !== undefined) {
      updateFields['lastLumenResetLocalDate'] = resetLocalDate;
    }

    if (resetDailyCounter) {
      updateFields['lumenRecommendationGeneratedToday'] = 0;
      updateFields['lastLumenReset'] = new Date();
    }

    await this._model.updateOne({ _id: userId }, { $set: updateFields }).exec();
  }

  async claimLumenMatchSlot(userId: string, utcHour: number, maxDailyQuota: number): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) return false;

    const updated = await this._model
      .findOneAndUpdate(
        {
          _id: userId,
          lumenEnabled: true,
          dailyMatchHours: utcHour,
          lumenRecommendationGeneratedToday: { $lt: maxDailyQuota },
        },
        {
          $pull: { dailyMatchHours: utcHour },
        },
        { new: true, projection: { _id: 1 } },
      )
      .exec();

    return Boolean(updated);
  }

  async incrementLumenGeneratedToday(userId: string, maxDailyQuota: number): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) return false;

    const updated = await this._model
      .findOneAndUpdate(
        {
          _id: userId,
          lumenEnabled: true,
          lumenRecommendationGeneratedToday: { $lt: maxDailyQuota },
        },
        {
          $inc: { lumenRecommendationGeneratedToday: 1 },
        },
        { new: true, projection: { _id: 1 } },
      )
      .exec();

    return Boolean(updated);
  }

  async getDashboardMetrics(range?: UserDashboardDateRangeFilter): Promise<UserDashboardMetricsSnapshot> {
    interface HeatmapBucketRow {
      readonly _id: { readonly date: string; readonly slot: number };
      readonly count: number;
    }
    interface DailySignupRow {
      readonly _id: string;
      readonly count: number;
    }

    const now = new Date();
    const todayUtcStartMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const heatmapStart = new Date(
      todayUtcStartMs - (USER_DASHBOARD_METRICS_POLICY.KYC_HEATMAP_DAYS - 1) * USER_DASHBOARD_METRICS_POLICY.MS_PER_DAY,
    );
    const signupsEnd = range ? new Date(range.endDate.getTime()) : now;
    const signupsEndUtcStartMs = Date.UTC(
      signupsEnd.getUTCFullYear(),
      signupsEnd.getUTCMonth(),
      signupsEnd.getUTCDate(),
    );
    const signupsStart = range
      ? new Date(
          Date.UTC(range.startDate.getUTCFullYear(), range.startDate.getUTCMonth(), range.startDate.getUTCDate()),
        )
      : new Date(
          todayUtcStartMs -
            (USER_DASHBOARD_METRICS_POLICY.DAILY_SIGNUPS_DAYS - 1) * USER_DASHBOARD_METRICS_POLICY.MS_PER_DAY,
        );
    const signupsStartUtcMs = signupsStart.getTime();

    const [totalUsers, activeUsers, suspendedUsers, bannedUsers, kycVerifiedUsers, heatmapRows, signupRows] =
      await Promise.all([
        this._model.countDocuments({}).exec(),
        this._model.countDocuments({ accountStatus: UserStatus.ACTIVE }).exec(),
        this._model.countDocuments({ accountStatus: UserStatus.SUSPENDED }).exec(),
        this._model.countDocuments({ accountStatus: UserStatus.BANNED }).exec(),
        this._model.countDocuments({ 'kycVerification.verificationStatus': VerificationStatus.APPROVED }).exec(),
        this._model
          .aggregate<HeatmapBucketRow>([
            {
              $addFields: {
                kycEventAt: { $ifNull: ['$kycVerification.approvedAt', '$kycVerification.submittedAt'] },
              },
            },
            {
              $match: {
                kycEventAt: { $gte: heatmapStart },
              },
            },
            {
              $project: {
                date: {
                  $dateToString: { format: USER_DASHBOARD_METRICS_POLICY.ISO_DATE_FORMAT, date: '$kycEventAt' },
                },
                slot: {
                  $floor: {
                    $divide: [
                      {
                        $add: [
                          { $multiply: [{ $hour: '$kycEventAt' }, USER_DASHBOARD_METRICS_POLICY.MINUTES_PER_HOUR] },
                          { $minute: '$kycEventAt' },
                        ],
                      },
                      USER_DASHBOARD_METRICS_POLICY.KYC_HEATMAP_SLOT_MINUTES,
                    ],
                  },
                },
              },
            },
            {
              $group: {
                _id: { date: '$date', slot: '$slot' },
                count: { $sum: 1 },
              },
            },
          ])
          .exec(),
        this._model
          .aggregate<DailySignupRow>([
            { $match: { createdAt: { $gte: signupsStart, $lte: signupsEnd } } },
            {
              $group: {
                _id: { $dateToString: { format: USER_DASHBOARD_METRICS_POLICY.ISO_DATE_FORMAT, date: '$createdAt' } },
                count: { $sum: 1 },
              },
            },
          ])
          .exec(),
      ]);

    const heatmapLookup = new Map<string, number>();
    for (const row of heatmapRows) {
      heatmapLookup.set(`${row._id.date}:${row._id.slot}`, row.count);
    }

    const currentUtcSlot = Math.floor(
      (now.getUTCHours() * USER_DASHBOARD_METRICS_POLICY.MINUTES_PER_HOUR + now.getUTCMinutes()) /
        USER_DASHBOARD_METRICS_POLICY.KYC_HEATMAP_SLOT_MINUTES,
    );
    const kycHeatmap: KycHeatmapDaySnapshot[] = [];
    for (let offset = USER_DASHBOARD_METRICS_POLICY.KYC_HEATMAP_DAYS - 1; offset >= 0; offset -= 1) {
      const dayDate = new Date(todayUtcStartMs - offset * USER_DASHBOARD_METRICS_POLICY.MS_PER_DAY);
      const dateStr = dayDate.toISOString().slice(0, USER_DASHBOARD_METRICS_POLICY.ISO_DATE_PREFIX_LENGTH);
      const isToday = offset === 0;
      const label = isToday
        ? USER_DASHBOARD_METRICS_POLICY.TODAY_LABEL
        : USER_DASHBOARD_METRICS_POLICY.UTC_WEEKDAY_LABELS[dayDate.getUTCDay()];
      const slots: (number | null)[] = [];
      for (let slot = 0; slot < USER_DASHBOARD_METRICS_POLICY.KYC_HEATMAP_SLOTS; slot += 1) {
        if (isToday && slot > currentUtcSlot) {
          slots.push(null);
        } else {
          slots.push(heatmapLookup.get(`${dateStr}:${slot}`) ?? USER_DASHBOARD_METRICS_POLICY.ZERO_COUNT);
        }
      }
      kycHeatmap.push({ date: dateStr, label, slots });
    }

    const signupLookup = new Map<string, number>();
    for (const row of signupRows) {
      signupLookup.set(row._id, row.count);
    }

    const dailySignups14d: DailyCountSnapshot[] = [];
    for (
      let dayMs = signupsStartUtcMs;
      dayMs <= signupsEndUtcStartMs;
      dayMs += USER_DASHBOARD_METRICS_POLICY.MS_PER_DAY
    ) {
      const dateStr = new Date(dayMs).toISOString().slice(0, USER_DASHBOARD_METRICS_POLICY.ISO_DATE_PREFIX_LENGTH);
      dailySignups14d.push({
        date: dateStr,
        count: signupLookup.get(dateStr) ?? USER_DASHBOARD_METRICS_POLICY.ZERO_COUNT,
      });
    }

    return {
      totalUsers,
      activeUsers,
      suspendedUsers,
      bannedUsers,
      kycVerifiedUsers,
      kycHeatmap,
      dailySignups14d,
    };
  }
}
