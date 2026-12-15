import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../shared/infrastructure/persistence/base-mongo.repository';
import { LumenRecommendation } from '../../domain/entities/lumen-recommendation.entity';
import { LumenRecommendationStatus } from '../../domain/enums/lumen.enums';
import { ILumenRecommendationRepository } from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { LumenRecommendationDocument, LumenRecommendationSchemaClass } from './lumen-recommendation.schema';
import { LumenRecommendationPersistenceMapper } from './mappers/lumen-recommendation-persistence.mapper';

@Injectable()
export class MongoLumenRecommendationRepository
  extends BaseRepository<LumenRecommendation, LumenRecommendationDocument>
  implements ILumenRecommendationRepository
{
  constructor(
    @InjectModel(LumenRecommendationSchemaClass.name)
    model: Model<LumenRecommendationDocument>,
    eventEmitter: EventEmitter2,
  ) {
    super(model, eventEmitter);
  }

  protected toDomain(document: LumenRecommendationDocument): LumenRecommendation {
    return LumenRecommendationPersistenceMapper.toDomain(document);
  }

  protected toPersistence(entity: LumenRecommendation): Record<string, unknown> {
    return LumenRecommendationPersistenceMapper.toPersistence(entity);
  }

  override async findById(id: string): Promise<LumenRecommendation | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return super.findById(id);
  }

  async findCandidateIdsForUser(userId: string): Promise<string[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const documents = await this._model
      .find({ userId: new Types.ObjectId(userId) }, { candidateId: 1 })
      .lean()
      .exec();
    return documents.map((doc) => doc.candidateId.toString());
  }

  async countPendingForUser(userId: string): Promise<number> {
    if (!Types.ObjectId.isValid(userId)) return 0;
    return this._model
      .countDocuments({
        userId: new Types.ObjectId(userId),
        status: LumenRecommendationStatus.PENDING,
        expiresAt: { $gt: new Date() },
      })
      .exec();
  }

  async findPendingByUserId(userId: string): Promise<LumenRecommendation[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const documents = await this._model
      .find({
        userId: new Types.ObjectId(userId),
        status: LumenRecommendationStatus.PENDING,
        expiresAt: { $gt: new Date() },
      })
      .sort({ createdAt: -1 })
      .exec();
    return LumenRecommendationPersistenceMapper.toDomainList(documents);
  }

  async findByIdAndUserId(id: string, userId: string): Promise<LumenRecommendation | null> {
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) return null;
    const document = await this._model
      .findOne({
        _id: new Types.ObjectId(id),
        userId: new Types.ObjectId(userId),
      })
      .exec();
    if (!document) return null;
    return this.toDomain(document);
  }

  async expireOverduePending(now: Date): Promise<number> {
    const result = await this._model
      .updateMany(
        {
          status: LumenRecommendationStatus.PENDING,
          expiresAt: { $lte: now },
        },
        {
          $set: {
            status: LumenRecommendationStatus.EXPIRED,
            actedAt: now,
          },
        },
      )
      .exec();
    return result.modifiedCount ?? 0;
  }
}
