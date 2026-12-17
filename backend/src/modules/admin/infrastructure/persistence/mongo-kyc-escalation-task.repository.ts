import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../../../shared/infrastructure/persistence/base-mongo.repository';
import { KycEscalationTask } from '../../domain/entities/kyc-escalation-task.entity';
import { KycEscalationTaskDocument, KycEscalationTaskSchemaClass } from './kyc-escalation-task.schema';
import {
  GetKycTasksFilters,
  IKycEscalationTaskRepository,
  PaginatedKycTaskResult,
} from '../../domain/interfaces/kyc-escalation-task-repository.interface';
import { KycTaskStatus } from '../../domain/enums/kyc-task-status.enum';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { KycTaskPersistenceMapper } from './mappers/kyc-task-persistence.mapper';

@Injectable()
export class KycEscalationTaskRepository
  extends BaseRepository<KycEscalationTask, KycEscalationTaskDocument>
  implements IKycEscalationTaskRepository
{
  constructor(
    @InjectModel(KycEscalationTaskSchemaClass.name) model: Model<KycEscalationTaskDocument>,
    eventEmitter: EventEmitter2,
  ) {
    super(model, eventEmitter);
  }

  protected toDomain(document: KycEscalationTaskDocument): KycEscalationTask {
    return KycTaskPersistenceMapper.toDomain(document);
  }

  protected toPersistence(entity: KycEscalationTask): Record<string, unknown> {
    return KycTaskPersistenceMapper.toPersistence(entity);
  }

  async findAllPaginated(filters: GetKycTasksFilters): Promise<PaginatedKycTaskResult> {
    const skip = (filters.page - 1) * filters.limit;
    const query: Record<string, unknown> = {};

    if (filters.status) query.taskStatus = filters.status;
    if (filters.claimStatus) query['claimDetails.status'] = filters.claimStatus;
    if (filters.claimedBy) query['claimDetails.claimedBy'] = filters.claimedBy;
    if (filters.search) {
      const escapedSearch = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = { $regex: escapedSearch, $options: 'i' };
      query.$or = [
        { legalName: searchRegex },
        { targetUserId: searchRegex },
        { 'claimDetails.claimedBy': searchRegex },
      ];
    }

    const [documents, total] = await Promise.all([
      this._model.find(query).skip(skip).limit(filters.limit).exec(),
      this._model.countDocuments(query).exec(),
    ]);

    return {
      data: KycTaskPersistenceMapper.toDomainList(documents),
      total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async existsForUser(targetUserId: string): Promise<boolean> {
    const count = await this._model.countDocuments({ targetUserId }).exec();
    return count > 0;
  }

  async existsActiveForUser(targetUserId: string): Promise<boolean> {
    const count = await this._model
      .countDocuments({
        targetUserId,
        taskStatus: KycTaskStatus.PENDING,
      })
      .exec();
    return count > 0;
  }

  async findLatestResubmissionOrPendingByUser(targetUserId: string): Promise<KycEscalationTask | null> {
    const document = await this._model
      .findOne({
        targetUserId,
        taskStatus: { $in: [KycTaskStatus.PENDING, KycTaskStatus.RESUBMISSION_REQUESTED] },
      })
      .sort({ updatedAt: -1, createdAt: -1 })
      .exec();

    if (!document) return null;
    return this.toDomain(document);
  }

  async findByTargetUserId(targetUserId: string, limit: number): Promise<KycEscalationTask[]> {
    const documents = await this._model.find({ targetUserId }).sort({ createdAt: -1 }).limit(limit).exec();
    return KycTaskPersistenceMapper.toDomainList(documents);
  }

  async countPendingByDaySince(sinceDate: Date): Promise<Readonly<Record<string, number>>> {
    interface DailyPendingRow {
      readonly _id: string;
      readonly count: number;
    }
    const rows = await this._model
      .aggregate<DailyPendingRow>([
        { $match: { taskStatus: KycTaskStatus.PENDING, createdAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ])
      .exec();

    const result: Record<string, number> = {};
    for (const row of rows) {
      result[row._id] = row.count;
    }
    return result;
  }
}
