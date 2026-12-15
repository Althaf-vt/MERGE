import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LumenActivityLog } from '../../domain/entities/lumen-activity-log.entity';
import {
  AdminLumenActivityQuery,
  LumenActivityEventCount,
  PaginatedLumenActivityLogsResult,
} from '../../domain/interfaces/lumen-admin-query.types';
import { ILumenActivityLogRepository } from '../../domain/interfaces/lumen-activity-log-repository.interface';
import { LUMEN_PERSISTENCE_CONFIG } from '../constants/lumen-persistence.constants';
import { LumenActivityEventAggregateRow } from './interfaces/lumen-persistence.types';
import { LumenActivityLogDocument, LumenActivityLogSchemaClass } from './lumen-activity-log.schema';
import { LumenActivityLogPersistenceMapper } from './mappers/lumen-activity-log-persistence.mapper';

@Injectable()
export class MongoLumenActivityLogRepository implements ILumenActivityLogRepository {
  constructor(
    @InjectModel(LumenActivityLogSchemaClass.name)
    private readonly _model: Model<LumenActivityLogDocument>,
  ) {}

  async create(log: LumenActivityLog): Promise<LumenActivityLog> {
    const created = new this._model(LumenActivityLogPersistenceMapper.toPersistence(log));
    const saved = await created.save();
    return LumenActivityLogPersistenceMapper.toDomain(saved);
  }

  async findByUserId(userId: string, limit: number): Promise<LumenActivityLog[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const safeLimit = Number.isFinite(limit)
      ? Math.max(LUMEN_PERSISTENCE_CONFIG.MIN_LIMIT, Math.floor(limit))
      : LUMEN_PERSISTENCE_CONFIG.MIN_LIMIT;
    const documents = await this._model
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .exec();
    return LumenActivityLogPersistenceMapper.toDomainList(documents);
  }

  async findPaginatedForAdmin(query: AdminLumenActivityQuery): Promise<PaginatedLumenActivityLogsResult> {
    const safePage = Number.isFinite(query.page)
      ? Math.max(LUMEN_PERSISTENCE_CONFIG.MIN_PAGE, Math.floor(query.page))
      : LUMEN_PERSISTENCE_CONFIG.MIN_PAGE;
    const safeLimit = Number.isFinite(query.limit)
      ? Math.max(LUMEN_PERSISTENCE_CONFIG.MIN_LIMIT, Math.floor(query.limit))
      : LUMEN_PERSISTENCE_CONFIG.MIN_LIMIT;
    const filter: Record<string, unknown> = {};

    if (query.userId !== undefined) {
      if (!Types.ObjectId.isValid(query.userId)) {
        return { items: [], total: 0, page: safePage, limit: safeLimit, totalPages: 0 };
      }
      filter.userId = new Types.ObjectId(query.userId);
    }

    if (query.eventType !== undefined) {
      filter.eventType = query.eventType;
    }

    const skip = (safePage - 1) * safeLimit;
    const [documents, total] = await Promise.all([
      this._model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).exec(),
      this._model.countDocuments(filter).exec(),
    ]);

    return {
      items: LumenActivityLogPersistenceMapper.toDomainList(documents),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: total > 0 ? Math.ceil(total / safeLimit) : 0,
    };
  }

  async getEventBreakdown(): Promise<LumenActivityEventCount[]> {
    const rows = await this._model
      .aggregate<LumenActivityEventAggregateRow>([
        {
          $group: {
            _id: '$eventType',
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ])
      .exec();

    return rows.map((row) => ({
      eventType: row._id,
      count: row.count,
    }));
  }
}
