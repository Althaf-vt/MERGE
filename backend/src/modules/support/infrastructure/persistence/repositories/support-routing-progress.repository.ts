import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SUPPORT_POLICY } from '../../../domain/constants/support.constants';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import {
  ISupportRoutingProgressRepository,
  SupportRoutingScanProgress,
} from '../../../domain/interfaces/support-routing-progress.interface';
import { SupportRoutingProgressPersistenceMapper } from '../mappers/support-routing-progress-persistence.mapper';
import {
  SupportRoutingProgressDocument,
  SupportRoutingProgressSchemaClass,
} from '../schemas/support-routing-progress.schema';

const MONGO_DUPLICATE_KEY_CODE = 11000;

@Injectable()
export class SupportRoutingProgressRepository implements ISupportRoutingProgressRepository {
  constructor(
    @InjectModel(SupportRoutingProgressSchemaClass.name)
    private readonly _model: Model<SupportRoutingProgressDocument>,
  ) {}

  async findOrInitializeByPoolKey(poolKey: SupportRoutingPoolKey): Promise<SupportRoutingScanProgress> {
    try {
      const doc = await this._model
        .findOneAndUpdate(
          { poolKey },
          {
            $setOnInsert: {
              poolKey,
              position: null,
              version: SUPPORT_POLICY.INITIAL_VERSION,
              updatedAt: new Date(),
            },
          },
          { upsert: true, returnDocument: 'after', timestamps: false },
        )
        .exec();

      return SupportRoutingProgressPersistenceMapper.toDomain(doc);
    } catch (error: unknown) {
      if (this._isDuplicateKeyError(error)) {
        const existing = await this._model.findOne({ poolKey }).exec();
        if (existing) {
          return SupportRoutingProgressPersistenceMapper.toDomain(existing);
        }
      }
      throw error;
    }
  }

  async checkpointIfVersionMatches(
    poolKey: SupportRoutingPoolKey,
    expectedVersion: number,
    position: SupportRoutingPosition,
  ): Promise<SupportRoutingScanProgress | null> {
    const doc = await this._model
      .findOneAndUpdate(
        { poolKey, version: expectedVersion },
        {
          $set: { position: SupportRoutingProgressPersistenceMapper.toPosition(position) },
          $inc: { version: 1 },
        },
        { returnDocument: 'after' },
      )
      .exec();

    return doc ? SupportRoutingProgressPersistenceMapper.toDomain(doc) : null;
  }

  async resetIfVersionMatches(
    poolKey: SupportRoutingPoolKey,
    expectedVersion: number,
  ): Promise<SupportRoutingScanProgress | null> {
    const doc = await this._model
      .findOneAndUpdate(
        { poolKey, version: expectedVersion },
        { $set: { position: null }, $inc: { version: 1 } },
        { returnDocument: 'after' },
      )
      .exec();

    return doc ? SupportRoutingProgressPersistenceMapper.toDomain(doc) : null;
  }

  private _isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === MONGO_DUPLICATE_KEY_CODE;
  }
}
