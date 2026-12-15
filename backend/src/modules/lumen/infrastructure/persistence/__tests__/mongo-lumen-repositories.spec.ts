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
});
