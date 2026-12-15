import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../shared/infrastructure/persistence/base-mongo.repository';
import { LumenRecommendation } from '../../domain/entities/lumen-recommendation.entity';
import { LumenRecommendationStatus } from '../../domain/enums/lumen.enums';
import {
  AdminLumenRecommendationsQuery,
  LumenRecommendationAnalyticsSummary,
  PaginatedLumenRecommendationsResult,
  UserLumenFeedQuery,
} from '../../domain/interfaces/lumen-admin-query.types';
import { ILumenRecommendationRepository } from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { LUMEN_PERSISTENCE_CONFIG } from '../constants/lumen-persistence.constants';
import { LumenRecommendationAggregateRow } from './interfaces/lumen-persistence.types';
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

  async findPaginatedForUser(query: UserLumenFeedQuery): Promise<PaginatedLumenRecommendationsResult> {
    const safePage = Number.isFinite(query.page)
      ? Math.max(LUMEN_PERSISTENCE_CONFIG.MIN_PAGE, Math.floor(query.page))
      : LUMEN_PERSISTENCE_CONFIG.MIN_PAGE;
    const safeLimit = Number.isFinite(query.limit)
      ? Math.max(LUMEN_PERSISTENCE_CONFIG.MIN_LIMIT, Math.floor(query.limit))
      : LUMEN_PERSISTENCE_CONFIG.MIN_LIMIT;

    if (!Types.ObjectId.isValid(query.userId)) {
      return { items: [], total: 0, page: safePage, limit: safeLimit, totalPages: 0 };
    }

    const filter: Record<string, unknown> = {
      userId: new Types.ObjectId(query.userId),
    };
    if (query.status !== undefined) {
      filter.status = query.status;
      if (query.status === LumenRecommendationStatus.PENDING) {
        filter.expiresAt = { $gt: new Date() };
      }
    }

    return this.executePaginatedQuery(filter, safePage, safeLimit);
  }

  async findPaginatedForAdmin(query: AdminLumenRecommendationsQuery): Promise<PaginatedLumenRecommendationsResult> {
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

    if (query.candidateId !== undefined) {
      if (!Types.ObjectId.isValid(query.candidateId)) {
        return { items: [], total: 0, page: safePage, limit: safeLimit, totalPages: 0 };
      }
      filter.candidateId = new Types.ObjectId(query.candidateId);
    }

    if (query.status !== undefined) {
      filter.status = query.status;
    }

    if (query.aiFallbackUsed !== undefined) {
      filter.aiFallbackUsed = query.aiFallbackUsed;
    }

    return this.executePaginatedQuery(filter, safePage, safeLimit);
  }

  async getAnalyticsSummary(): Promise<LumenRecommendationAnalyticsSummary> {
    const rows = await this._model
      .aggregate<LumenRecommendationAggregateRow>([
        {
          $group: {
            _id: null,
            totalRecommendations: { $sum: 1 },
            pendingCount: {
              $sum: { $cond: [{ $eq: ['$status', LumenRecommendationStatus.PENDING] }, 1, 0] },
            },
            approvedCount: {
              $sum: { $cond: [{ $eq: ['$status', LumenRecommendationStatus.APPROVED_AND_SENT] }, 1, 0] },
            },
            discardedCount: {
              $sum: { $cond: [{ $eq: ['$status', LumenRecommendationStatus.DISCARDED] }, 1, 0] },
            },
            expiredCount: {
              $sum: { $cond: [{ $eq: ['$status', LumenRecommendationStatus.EXPIRED] }, 1, 0] },
            },
            instantMatchCount: {
              $sum: { $cond: ['$isInstantMatch', 1, 0] },
            },
            draftEditedCount: {
              $sum: { $cond: ['$draftEdited', 1, 0] },
            },
            aiFallbackCount: {
              $sum: { $cond: ['$aiFallbackUsed', 1, 0] },
            },
            averageMatchScore: { $avg: '$matchScore' },
          },
        },
      ])
      .exec();

    const summary = rows[0];
    if (!summary) {
      return {
        totalRecommendations: 0,
        pendingCount: 0,
        approvedCount: 0,
        discardedCount: 0,
        expiredCount: 0,
        instantMatchCount: 0,
        draftEditedCount: 0,
        aiFallbackCount: 0,
        averageMatchScore: 0,
        approvalRate: 0,
      };
    }

    const averageMatchScore = Number(
      (summary.averageMatchScore ?? 0).toFixed(LUMEN_PERSISTENCE_CONFIG.ANALYTICS_DECIMAL_PLACES),
    );
    const approvalRate =
      summary.totalRecommendations > 0
        ? Number(
            ((summary.approvedCount / summary.totalRecommendations) * LUMEN_PERSISTENCE_CONFIG.PERCENTAGE_BASE).toFixed(
              LUMEN_PERSISTENCE_CONFIG.ANALYTICS_DECIMAL_PLACES,
            ),
          )
        : 0;

    return {
      totalRecommendations: summary.totalRecommendations,
      pendingCount: summary.pendingCount,
      approvedCount: summary.approvedCount,
      discardedCount: summary.discardedCount,
      expiredCount: summary.expiredCount,
      instantMatchCount: summary.instantMatchCount,
      draftEditedCount: summary.draftEditedCount,
      aiFallbackCount: summary.aiFallbackCount,
      averageMatchScore,
      approvalRate,
    };
  }

  private async executePaginatedQuery(
    filter: Record<string, unknown>,
    page: number,
    limit: number,
  ): Promise<PaginatedLumenRecommendationsResult> {
    const skip = (page - 1) * limit;
    const [documents, total] = await Promise.all([
      this._model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this._model.countDocuments(filter).exec(),
    ]);

    return {
      items: LumenRecommendationPersistenceMapper.toDomainList(documents),
      total,
      page,
      limit,
      totalPages: total > 0 ? Math.ceil(total / limit) : 0,
    };
  }
}
