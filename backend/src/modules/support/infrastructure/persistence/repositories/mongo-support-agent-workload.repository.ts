import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SupportAgentWorkload } from '../../../domain/entities/support-agent-workload.entity';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import { ISupportAgentWorkloadRepository } from '../../../domain/interfaces/support-workload-pool-repository.interface';
import { SupportAgentWorkloadPersistenceMapper } from '../mappers/support-agent-workload-persistence.mapper';
import {
  SupportAgentWorkloadDocument,
  SupportAgentWorkloadSchemaClass,
} from '../schemas/support-agent-workload.schema';
import { MongoSupportTransactionRunner } from '../services/mongo-support-transaction.runner';

@Injectable()
export class MongoSupportAgentWorkloadRepository implements ISupportAgentWorkloadRepository {
  constructor(
    @InjectModel(SupportAgentWorkloadSchemaClass.name)
    private readonly _model: Model<SupportAgentWorkloadDocument>,
  ) {}

  async findByAdminId(adminId: string): Promise<SupportAgentWorkload | null> {
    const doc = await this._model.findOne({ adminId }).exec();
    return doc ? SupportAgentWorkloadPersistenceMapper.toDomain(doc) : null;
  }

  async findByAdminIds(adminIds: readonly string[]): Promise<SupportAgentWorkload[]> {
    const uniqueIds = Array.from(new Set(adminIds));
    if (uniqueIds.length === 0) return [];
    const docs = await this._model.find({ adminId: { $in: uniqueIds } }).exec();
    return SupportAgentWorkloadPersistenceMapper.toDomainList(docs);
  }

  async tryReserveSlot(
    adminId: string,
    maxCapacity: number,
    allowOverride: boolean,
    session: SupportTransactionSession,
  ): Promise<SupportAgentWorkload | null> {
    const mongoSession = MongoSupportTransactionRunner.unwrapSession(session);

    await this._model
      .findOneAndUpdate(
        { adminId },
        { $setOnInsert: { adminId, activeCount: 0 } },
        { upsert: true, returnDocument: 'after', session: mongoSession },
      )
      .exec();

    const filter: Record<string, unknown> = allowOverride
      ? { adminId }
      : { adminId, activeCount: { $lt: maxCapacity } };

    const updated = await this._model
      .findOneAndUpdate(filter, { $inc: { activeCount: 1 } }, { returnDocument: 'after', session: mongoSession })
      .exec();

    return updated ? SupportAgentWorkloadPersistenceMapper.toDomain(updated) : null;
  }

  async releaseSlot(adminId: string, session: SupportTransactionSession): Promise<SupportAgentWorkload | null> {
    const mongoSession = MongoSupportTransactionRunner.unwrapSession(session);
    const updated = await this._model
      .findOneAndUpdate(
        { adminId, activeCount: { $gt: 0 } },
        { $inc: { activeCount: -1 } },
        { returnDocument: 'after', session: mongoSession },
      )
      .exec();

    return updated ? SupportAgentWorkloadPersistenceMapper.toDomain(updated) : null;
  }
}
