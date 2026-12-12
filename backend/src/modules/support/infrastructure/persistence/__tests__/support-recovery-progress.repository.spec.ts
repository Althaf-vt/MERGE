import { getConnectionToken, getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Model } from 'mongoose';
import { SupportRecoveryProgressRepository } from '../repositories/support-recovery-progress.repository';
import {
  SupportRecoveryProgressDocument,
  SupportRecoveryProgressSchema,
  SupportRecoveryProgressSchemaClass,
} from '../schemas/support-recovery-progress.schema';

describe('SupportRecoveryProgressRepository', () => {
  let moduleRef: TestingModule;
  let connection: Connection;
  let model: Model<SupportRecoveryProgressDocument>;
  let repository: SupportRecoveryProgressRepository;
  const leaseDurationMs = 30_000;

  beforeAll(async () => {
    const uri = `mongodb://127.0.0.1:27017/merge_test_support_recovery_${process.pid}_${Date.now()}`;
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, { serverSelectionTimeoutMS: 3000 }),
        MongooseModule.forFeature([
          { name: SupportRecoveryProgressSchemaClass.name, schema: SupportRecoveryProgressSchema },
        ]),
      ],
      providers: [SupportRecoveryProgressRepository],
    }).compile();
    connection = moduleRef.get<Connection>(getConnectionToken());
    model = moduleRef.get<Model<SupportRecoveryProgressDocument>>(
      getModelToken(SupportRecoveryProgressSchemaClass.name),
    );
    await model.syncIndexes();
    repository = moduleRef.get(SupportRecoveryProgressRepository);
  });

  afterEach(async () => {
    await model.deleteMany({});
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await moduleRef.close();
  });

  it('acquires once under contention from a clean slate, renews, and preserves cursors across release', async () => {
    const t0 = new Date('2026-12-01T10:00:00Z');
    const attempts = await Promise.all([
      repository.tryAcquireLease(t0, leaseDurationMs),
      repository.tryAcquireLease(t0, leaseDurationMs),
      repository.tryAcquireLease(t0, leaseDurationMs),
    ]);
    const winners = attempts.filter((attempt) => attempt !== null);
    expect(winners).toHaveLength(1);
    const lease = winners[0];
    expect(lease.cursors).toEqual({
      classification: null,
      firstResponseSla: null,
      resolutionSla: null,
      aging: null,
      storedOccurrences: null,
      legacyAlertConditions: null,
      pendingDeliveries: null,
    });

    const t1 = new Date(t0.getTime() + 10_000);
    await expect(repository.renewLease('stale-owner', t1, leaseDurationMs)).resolves.toBeNull();
    const renewedUntil = await repository.renewLease(lease.ownerToken, t1, leaseDurationMs);
    expect(renewedUntil).toEqual(new Date(t1.getTime() + leaseDurationMs));

    const datedCursor = { sortAt: new Date('2026-12-01T09:00:00Z'), ticketId: 'ticket-class-1' };
    await expect(
      repository.checkpointCursor(lease.ownerToken, t1, { source: 'classification', cursor: datedCursor }),
    ).resolves.toBe(true);
    await expect(
      repository.checkpointCursor(lease.ownerToken, t1, { source: 'storedOccurrences', cursor: 'occ-1' }),
    ).resolves.toBe(true);
    await expect(
      repository.checkpointCursor('stale-owner', t1, { source: 'aging', cursor: 'ticket-aging-1' }),
    ).resolves.toBe(false);

    await expect(repository.releaseLease('stale-owner', t1)).resolves.toBe(false);
    await expect(repository.releaseLease(lease.ownerToken, t1)).resolves.toBe(true);

    const nextLease = await repository.tryAcquireLease(t1, leaseDurationMs);
    expect(nextLease).not.toBeNull();
    expect(nextLease?.ownerToken).not.toBe(lease.ownerToken);
    expect(nextLease?.cursors.classification).toEqual(datedCursor);
    expect(nextLease?.cursors.storedOccurrences).toBe('occ-1');
    expect(nextLease?.cursors.aging).toBeNull();
  });

  it('allows takeover after lease expiry and rejects stale owner writes and releases', async () => {
    const t0 = new Date('2026-12-01T10:00:00Z');
    const first = (await repository.tryAcquireLease(t0, leaseDurationMs))!;
    await expect(
      repository.checkpointCursor(first.ownerToken, t0, { source: 'pendingDeliveries', cursor: 'del-1' }),
    ).resolves.toBe(true);

    const afterExpiry = new Date(t0.getTime() + leaseDurationMs + 1);
    const second = await repository.tryAcquireLease(afterExpiry, leaseDurationMs);
    expect(second).not.toBeNull();
    expect(second?.ownerToken).not.toBe(first.ownerToken);
    expect(second?.cursors.pendingDeliveries).toBe('del-1');

    // Old owner cannot renew, checkpoint, or release after expiry/takeover.
    await expect(repository.renewLease(first.ownerToken, afterExpiry, leaseDurationMs)).resolves.toBeNull();
    await expect(
      repository.checkpointCursor(first.ownerToken, afterExpiry, { source: 'pendingDeliveries', cursor: 'del-999' }),
    ).resolves.toBe(false);
    await expect(repository.releaseLease(first.ownerToken, afterExpiry)).resolves.toBe(false);

    const third = await repository.tryAcquireLease(afterExpiry, leaseDurationMs);
    expect(third).toBeNull();
  });
});
