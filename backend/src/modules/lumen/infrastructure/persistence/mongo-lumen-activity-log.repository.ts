import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LumenActivityLog } from '../../domain/entities/lumen-activity-log.entity';
import { ILumenActivityLogRepository } from '../../domain/interfaces/lumen-activity-log-repository.interface';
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
    const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 1;
    const documents = await this._model
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .exec();
    return LumenActivityLogPersistenceMapper.toDomainList(documents);
  }
}
