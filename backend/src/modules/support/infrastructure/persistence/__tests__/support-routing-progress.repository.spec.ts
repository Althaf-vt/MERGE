import { getConnectionToken, getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Model } from 'mongoose';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import { SupportRoutingProgressRepository } from '../repositories/support-routing-progress.repository';
import {
  SupportRoutingProgressDocument,
  SupportRoutingProgressSchema,
  SupportRoutingProgressSchemaClass,
} from '../schemas/support-routing-progress.schema';

describe('SupportRoutingProgressRepository', () => {
  let moduleRef: TestingModule;
  let connection: Connection;
  let model: Model<SupportRoutingProgressDocument>;
  let repository: SupportRoutingProgressRepository;

  beforeAll(async () => {
    const uri = `mongodb://127.0.0.1:27017/merge_test_support_progress_${process.pid}_${Date.now()}`;
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, { serverSelectionTimeoutMS: 3000 }),
        MongooseModule.forFeature([
          { name: SupportRoutingProgressSchemaClass.name, schema: SupportRoutingProgressSchema },
        ]),
      ],
      providers: [SupportRoutingProgressRepository],
    }).compile();
    connection = moduleRef.get<Connection>(getConnectionToken());
    model = moduleRef.get<Model<SupportRoutingProgressDocument>>(getModelToken(SupportRoutingProgressSchemaClass.name));
    await model.syncIndexes();
    repository = moduleRef.get(SupportRoutingProgressRepository);
  });

  afterEach(async () => {
    await model.deleteMany({});
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await moduleRef.close();
  });

  it('atomically initializes once per pool and isolates pools', async () => {
    const [first, second, third] = await Promise.all([
      repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.GENERAL),
      repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.GENERAL),
      repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.SAFETY),
    ]);

    expect(first.position).toBeNull();
    expect(first.version).toBe(1);
    expect(second.version).toBe(1);
    expect(third.poolKey).toBe(SupportRoutingPoolKey.SAFETY);
    expect(third.version).toBe(1);
    await expect(model.countDocuments({})).resolves.toBe(2);
  });

  it('round-trips nullable and dated positions, resets, and rejects stale checkpoint versions', async () => {
    const initial = await repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.GENERAL);
    const safety = await repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.SAFETY);

    const nullDuePosition: SupportRoutingPosition = {
      effectivePriorityScore: 200,
      slaBreached: false,
      resolutionDueAt: null,
      createdAt: new Date('2026-12-01T10:00:00Z'),
      ticketId: '64b000000000000000000001',
    };
    const datedPosition: SupportRoutingPosition = {
      effectivePriorityScore: 200,
      slaBreached: true,
      resolutionDueAt: new Date('2026-12-02T10:00:00Z'),
      createdAt: new Date('2026-12-01T11:00:00Z'),
      ticketId: '64b000000000000000000002',
    };

    const cp1 = await repository.checkpointIfVersionMatches(
      SupportRoutingPoolKey.GENERAL,
      initial.version,
      nullDuePosition,
    );
    expect(cp1).toMatchObject({ position: nullDuePosition, version: 2 });

    // Stale version checkpoint and reset must both be rejected without mutating version 2.
    await expect(
      repository.checkpointIfVersionMatches(SupportRoutingPoolKey.GENERAL, initial.version, datedPosition),
    ).resolves.toBeNull();
    await expect(repository.resetIfVersionMatches(SupportRoutingPoolKey.GENERAL, initial.version)).resolves.toBeNull();

    // Concurrent checkpoints at version 2: exactly one wins.
    const [winner, loser] = await Promise.all([
      repository.checkpointIfVersionMatches(SupportRoutingPoolKey.GENERAL, 2, datedPosition),
      repository.checkpointIfVersionMatches(SupportRoutingPoolKey.GENERAL, 2, nullDuePosition),
    ]);
    expect([winner, loser].filter((res) => res !== null)).toHaveLength(1);

    const afterRace = await repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.GENERAL);
    expect(afterRace.version).toBe(3);

    const reset = await repository.resetIfVersionMatches(SupportRoutingPoolKey.GENERAL, afterRace.version);
    expect(reset).toMatchObject({ position: null, version: 4 });
    await expect(repository.findOrInitializeByPoolKey(SupportRoutingPoolKey.SAFETY)).resolves.toMatchObject({
      position: null,
      version: safety.version,
    });
  });
});
