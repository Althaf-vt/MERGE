import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SupportRotationPool } from '../../../domain/entities/support-rotation-pool.entity';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { ISupportRotationPoolRepository } from '../../../domain/interfaces/support-workload-pool-repository.interface';
import { SupportRotationPoolPersistenceMapper } from '../mappers/support-rotation-pool-persistence.mapper';
import { SupportRotationPoolDocument, SupportRotationPoolSchemaClass } from '../schemas/support-rotation-pool.schema';

@Injectable()
export class SupportRotationPoolRepository implements ISupportRotationPoolRepository {
  constructor(
    @InjectModel(SupportRotationPoolSchemaClass.name)
    private readonly _model: Model<SupportRotationPoolDocument>,
  ) {}

  async findOrCreateByPoolKey(poolKey: SupportRoutingPoolKey): Promise<SupportRotationPool> {
    const doc = await this._model
      .findOneAndUpdate(
        { poolKey },
        { $setOnInsert: { lastAssignedAdminId: null, updatedAt: new Date() } },
        { upsert: true, returnDocument: 'after', timestamps: false },
      )
      .exec();

    return SupportRotationPoolPersistenceMapper.toDomain(doc);
  }

  async advanceCursor(poolKey: SupportRoutingPoolKey, adminId: string): Promise<SupportRotationPool> {
    const doc = await this._model
      .findOneAndUpdate(
        { poolKey },
        { $set: { lastAssignedAdminId: adminId } },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();

    return SupportRotationPoolPersistenceMapper.toDomain(doc);
  }
}
