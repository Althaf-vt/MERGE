jest.mock('@nestjs/event-emitter', () => ({
  EventEmitter2: jest.fn().mockImplementation(() => ({ emitAsync: jest.fn() })),
}));

import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';
import { LumenActivityLog } from '../../../domain/entities/lumen-activity-log.entity';
import { LumenRecommendation } from '../../../domain/entities/lumen-recommendation.entity';
import { LumenActivityEventType, LumenRecommendationStatus } from '../../../domain/enums/lumen.enums';
import { LumenActivityLogDocument } from '../lumen-activity-log.schema';
import { LumenRecommendationDocument } from '../lumen-recommendation.schema';
import { LumenActivityLogPersistenceMapper } from '../mappers/lumen-activity-log-persistence.mapper';
import { LumenRecommendationPersistenceMapper } from '../mappers/lumen-recommendation-persistence.mapper';
import { MongoLumenActivityLogRepository } from '../mongo-lumen-activity-log.repository';
import { MongoLumenRecommendationRepository } from '../mongo-lumen-recommendation.repository';

describe('Lumen persistence mappers & repositories', () => {
  it('round-trips LumenRecommendation through LumenRecommendationPersistenceMapper', () => {
    const userId = new Types.ObjectId();
    const candidateId = new Types.ObjectId();
    const recId = new Types.ObjectId();
    const connId = new Types.ObjectId();
    const expiresAt = new Date('2026-12-17T12:00:00.000Z');

    const entity = new LumenRecommendation({
      id: recId.toString(),
      recommendationCode: 'MRG-LMN-20261215-0001',
      userId: userId.toString(),
      candidateId: candidateId.toString(),
      matchScore: 91,
      assessment: 'Strong communication alignment.',
      compatibilityHighlights: ['Shared goals'],
      selectionReasons: ['High vector score'],
      alignmentAreas: ['Communication'],
      initialDraftMessage: 'Hey there!',
      aiFallbackUsed: false,
      modelUsed: 'gemini-2.5-flash',
      status: LumenRecommendationStatus.PENDING,
      finalSentMessage: null,
      draftEdited: false,
      resultingConnectionId: connId.toString(),
      isInstantMatch: false,
      actedAt: null,
      expiresAt,
      scheduledForLocalDate: '2026-12-15',
      scheduledUtcHour: 11,
    });

    const persistence = LumenRecommendationPersistenceMapper.toPersistence(entity);
    expect(persistence['userId']).toBeInstanceOf(Types.ObjectId);
    expect(persistence['candidateId']).toBeInstanceOf(Types.ObjectId);
    expect(persistence['resultingConnectionId']).toBeInstanceOf(Types.ObjectId);

    const domain = LumenRecommendationPersistenceMapper.toDomain({
      _id: recId,
      ...(persistence as unknown as Omit<LumenRecommendationDocument, '_id'>),
    } as LumenRecommendationDocument);

    expect(domain.id).toBe(recId.toString());
    expect(domain.userId).toBe(userId.toString());
    expect(domain.candidateId).toBe(candidateId.toString());
    expect(domain.matchScore).toBe(91);
  });

  it('guards invalid ObjectIds in MongoLumenRecommendationRepository and expires overdue pending records', async () => {
    const updateManyExec = jest.fn().mockResolvedValue({ modifiedCount: 3 });
    const mockModel = {
      findById: jest.fn(),
      updateMany: jest.fn().mockReturnValue({ exec: updateManyExec }),
    } as unknown as Model<LumenRecommendationDocument>;

    const repo = new MongoLumenRecommendationRepository(mockModel, new EventEmitter2());

    expect(await repo.findById('not-an-object-id')).toBeNull();
    expect(await repo.findCandidateIdsForUser('not-an-object-id')).toEqual([]);
    expect(await repo.countPendingForUser('not-an-object-id')).toBe(0);
    expect(await repo.findPendingByUserId('not-an-object-id')).toEqual([]);
    expect(await repo.findByIdAndUserId('bad', new Types.ObjectId().toString())).toBeNull();

    const expiredCount = await repo.expireOverduePending(new Date('2026-12-15T12:00:00.000Z'));
    expect(expiredCount).toBe(3);
  });

  it('maps and queries LumenActivityLog safely', async () => {
    const userId = new Types.ObjectId();
    const logId = new Types.ObjectId();
    const entity = new LumenActivityLog({
      id: logId.toString(),
      userId: userId.toString(),
      candidateId: null,
      eventType: LumenActivityEventType.NO_ELIGIBLE_CANDIDATE,
      metadata: { reason: 'empty-pool' },
    });

    const persistence = LumenActivityLogPersistenceMapper.toPersistence(entity);
    expect(persistence['userId']).toBeInstanceOf(Types.ObjectId);
    expect(persistence['candidateId']).toBeNull();

    const mockDoc = {
      _id: logId,
      userId,
      candidateId: null,
      eventType: LumenActivityEventType.NO_ELIGIBLE_CANDIDATE,
      metadata: { reason: 'empty-pool' },
      createdAt: new Date('2026-12-15T12:00:00.000Z'),
    } as unknown as LumenActivityLogDocument;

    const findExec = jest.fn().mockResolvedValue([mockDoc]);
    const mockModel = {
      find: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({ exec: findExec }),
        }),
      }),
    } as unknown as Model<LumenActivityLogDocument>;

    const repo = new MongoLumenActivityLogRepository(mockModel);
    expect(await repo.findByUserId('bad-id', 10)).toEqual([]);
    const results = await repo.findByUserId(userId.toString(), 10);
    expect(results).toHaveLength(1);
    expect(results[0].eventType).toBe(LumenActivityEventType.NO_ELIGIBLE_CANDIDATE);
  });

  it('paginates user/admin recommendations and aggregates analytics summary', async () => {
    const userId = new Types.ObjectId();
    const candidateId = new Types.ObjectId();
    const recId = new Types.ObjectId();
    const mockDoc = {
      _id: recId,
      recommendationCode: 'MRG-LMN-20261215-0002',
      userId,
      candidateId,
      matchScore: 88,
      assessment: 'Great alignment.',
      compatibilityHighlights: ['Shared goals'],
      selectionReasons: ['High vector score'],
      alignmentAreas: ['Values'],
      initialDraftMessage: 'Hello!',
      aiFallbackUsed: false,
      modelUsed: 'gemini-2.5-flash',
      status: LumenRecommendationStatus.PENDING,
      finalSentMessage: null,
      draftEdited: false,
      resultingConnectionId: null,
      isInstantMatch: false,
      actedAt: null,
      expiresAt: new Date('2026-12-17T12:00:00.000Z'),
      scheduledForLocalDate: '2026-12-15',
      scheduledUtcHour: 11,
    } as unknown as LumenRecommendationDocument;

    const findExec = jest.fn().mockResolvedValue([mockDoc]);
    const countExec = jest.fn().mockResolvedValue(1);
    const aggregateExec = jest.fn().mockResolvedValue([
      {
        totalRecommendations: 4,
        pendingCount: 1,
        approvedCount: 2,
        discardedCount: 1,
        expiredCount: 0,
        instantMatchCount: 1,
        draftEditedCount: 1,
        aiFallbackCount: 0,
        averageMatchScore: 85.25,
      },
    ]);

    const mockModel = {
      find: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: findExec }),
          }),
        }),
      }),
      countDocuments: jest.fn().mockReturnValue({ exec: countExec }),
      aggregate: jest.fn().mockReturnValue({ exec: aggregateExec }),
    } as unknown as Model<LumenRecommendationDocument>;

    const repo = new MongoLumenRecommendationRepository(mockModel, new EventEmitter2());

    expect(await repo.findPaginatedForUser({ userId: 'bad-id', page: 1, limit: 10 })).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });

    const userFeed = await repo.findPaginatedForUser({
      userId: userId.toString(),
      status: LumenRecommendationStatus.PENDING,
      page: 1,
      limit: 10,
    });
    expect(userFeed.total).toBe(1);
    expect(userFeed.totalPages).toBe(1);
    expect(userFeed.items[0].id).toBe(recId.toString());

    const adminFeed = await repo.findPaginatedForAdmin({
      userId: userId.toString(),
      candidateId: candidateId.toString(),
      aiFallbackUsed: false,
      page: 1,
      limit: 10,
    });
    expect(adminFeed.total).toBe(1);

    const summary = await repo.getAnalyticsSummary();
    expect(summary.totalRecommendations).toBe(4);
    expect(summary.approvedCount).toBe(2);
    expect(summary.averageMatchScore).toBe(85.3);
    expect(summary.approvalRate).toBe(50);
  });

  it('paginates admin activity logs and aggregates event breakdown', async () => {
    const userId = new Types.ObjectId();
    const logId = new Types.ObjectId();
    const mockDoc = {
      _id: logId,
      userId,
      candidateId: null,
      eventType: LumenActivityEventType.GENERATED,
      metadata: {},
      createdAt: new Date('2026-12-15T12:00:00.000Z'),
    } as unknown as LumenActivityLogDocument;

    const findExec = jest.fn().mockResolvedValue([mockDoc]);
    const countExec = jest.fn().mockResolvedValue(1);
    const aggregateExec = jest.fn().mockResolvedValue([
      { _id: LumenActivityEventType.GENERATED, count: 5 },
      { _id: LumenActivityEventType.APPROVED, count: 3 },
    ]);

    const mockModel = {
      find: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: findExec }),
          }),
        }),
      }),
      countDocuments: jest.fn().mockReturnValue({ exec: countExec }),
      aggregate: jest.fn().mockReturnValue({ exec: aggregateExec }),
    } as unknown as Model<LumenActivityLogDocument>;

    const repo = new MongoLumenActivityLogRepository(mockModel);

    expect(await repo.findPaginatedForAdmin({ userId: 'bad-id', page: 1, limit: 10 })).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });

    const page = await repo.findPaginatedForAdmin({
      userId: userId.toString(),
      eventType: LumenActivityEventType.GENERATED,
      page: 1,
      limit: 10,
    });
    expect(page.total).toBe(1);
    expect(page.items[0].id).toBe(logId.toString());

    const breakdown = await repo.getEventBreakdown();
    expect(breakdown).toEqual([
      { eventType: LumenActivityEventType.GENERATED, count: 5 },
      { eventType: LumenActivityEventType.APPROVED, count: 3 },
    ]);
  });
});
