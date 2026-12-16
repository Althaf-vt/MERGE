import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../../../shared/infrastructure/persistence/base-mongo.repository';
import { PhotoVerificationTask } from '../../domain/entities/photo-verification-task.entity';
import { PhotoVerificationTaskDocument, PhotoVerificationTaskSchemaClass } from './photo-verification-task.schema';
import {
  GetPhotoTasksFilters,
  IPhotoVerificationTaskRepository,
  PaginatedPhotoTasksResult,
} from '../../domain/interfaces/photo-verification-task-repository.interface';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PhotoTaskPersistenceMapper } from './mappers/photo-task-persistence.mapper';
import { PhotoTaskStatus } from '../../domain/enums/photo-task-status.enum';

@Injectable()
export class PhotoVerificationTaskRepository
  extends BaseRepository<PhotoVerificationTask, PhotoVerificationTaskDocument>
  implements IPhotoVerificationTaskRepository
{
  constructor(
    @InjectModel(PhotoVerificationTaskSchemaClass.name) model: Model<PhotoVerificationTaskDocument>,
    eventEmitter: EventEmitter2,
  ) {
    super(model, eventEmitter);
  }

  protected toDomain(document: PhotoVerificationTaskDocument): PhotoVerificationTask {
    return PhotoTaskPersistenceMapper.toDomain(document);
  }

  protected toPersistence(entity: PhotoVerificationTask): Record<string, unknown> {
    return PhotoTaskPersistenceMapper.toPersistence(entity);
  }

  async findAllPaginated(filters: GetPhotoTasksFilters): Promise<PaginatedPhotoTasksResult> {
    const skip = (filters.page - 1) * filters.limit;
    const query: Record<string, unknown> = {};

    if (filters.status) query.taskStatus = filters.status;
    if (filters.claimStatus) query['claimDetails.status'] = filters.claimStatus;
    if (filters.claimedBy) query['claimDetails.claimedBy'] = filters.claimedBy;

    const [documents, total] = await Promise.all([
      this._model.find(query).skip(skip).limit(filters.limit).exec(),
      this._model.countDocuments(query).exec(),
    ]);

    return {
      data: PhotoTaskPersistenceMapper.toDomainList(documents),
      total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async existsForPhoto(photoId: string): Promise<boolean> {
    const count = await this._model.countDocuments({ photoId }).exec();
    return count > 0;
  }

  async findByTargetUserId(targetUserId: string, limit: number): Promise<PhotoVerificationTask[]> {
    const documents = await this._model.find({ targetUserId }).sort({ createdAt: -1 }).limit(limit).exec();
    return PhotoTaskPersistenceMapper.toDomainList(documents);
  }

  async countPendingByDaySince(sinceDate: Date): Promise<Readonly<Record<string, number>>> {
    interface DailyPendingRow {
      readonly _id: string;
      readonly count: number;
    }
    const rows = await this._model
      .aggregate<DailyPendingRow>([
        { $match: { taskStatus: PhotoTaskStatus.PENDING, createdAt: { $gte: sinceDate } } },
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
