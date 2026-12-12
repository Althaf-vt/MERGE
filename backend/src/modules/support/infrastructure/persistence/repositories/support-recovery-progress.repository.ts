import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ISupportRecoveryProgressRepository,
  SupportRecoveryCursorUpdate,
  SupportRecoveryLeaseState,
} from '../../../domain/interfaces/support-recovery-progress.interface';
import {
  SUPPORT_RECOVERY_DUPLICATE_KEY_CODE,
  SUPPORT_RECOVERY_SINGLETON_KEY,
} from '../constants/support-recovery-progress-persistence.constant';
import { SupportRecoveryProgressPersistenceMapper } from '../mappers/support-recovery-progress-persistence.mapper';
import {
  SupportRecoveryProgressDocument,
  SupportRecoveryProgressSchemaClass,
} from '../schemas/support-recovery-progress.schema';

@Injectable()
export class SupportRecoveryProgressRepository implements ISupportRecoveryProgressRepository {
  constructor(
    @InjectModel(SupportRecoveryProgressSchemaClass.name)
    private readonly _model: Model<SupportRecoveryProgressDocument>,
  ) {}

  public async tryAcquireLease(now: Date, leaseDurationMs: number): Promise<SupportRecoveryLeaseState | null> {
    if (!Number.isSafeInteger(leaseDurationMs) || leaseDurationMs <= 0) return null;

    const ownerToken = randomUUID();
    const leaseExpiresAt = new Date(now.getTime() + leaseDurationMs);
    try {
      const doc = await this._model
        .findOneAndUpdate(
          {
            leaseKey: SUPPORT_RECOVERY_SINGLETON_KEY,
            $or: [{ ownerToken: null }, { leaseExpiresAt: null }, { leaseExpiresAt: { $lte: now } }],
          },
          {
            $set: { ownerToken, leaseExpiresAt },
            $setOnInsert: {
              leaseKey: SUPPORT_RECOVERY_SINGLETON_KEY,
              cursors: SupportRecoveryProgressPersistenceMapper.emptyCursors(),
            },
          },
          { upsert: true, returnDocument: 'after', runValidators: true },
        )
        .exec();

      return doc ? SupportRecoveryProgressPersistenceMapper.toLeaseState(doc) : null;
    } catch (error: unknown) {
      if (this._isDuplicateKeyError(error)) return null;
      throw error;
    }
  }

  public async renewLease(ownerToken: string, now: Date, leaseDurationMs: number): Promise<Date | null> {
    if (!ownerToken || !Number.isSafeInteger(leaseDurationMs) || leaseDurationMs <= 0) return null;

    const nextExpiresAt = new Date(now.getTime() + leaseDurationMs);
    const result = await this._model
      .updateOne(this._activeOwnerFilter(ownerToken, now), { $set: { leaseExpiresAt: nextExpiresAt } })
      .exec();

    return result.matchedCount === 1 ? nextExpiresAt : null;
  }

  public async checkpointCursor(ownerToken: string, now: Date, update: SupportRecoveryCursorUpdate): Promise<boolean> {
    if (!ownerToken) return false;

    const result = await this._model
      .updateOne(this._activeOwnerFilter(ownerToken, now), {
        $set: SupportRecoveryProgressPersistenceMapper.toCursorSetFields(update),
      })
      .exec();

    return result.matchedCount === 1;
  }

  public async releaseLease(ownerToken: string, now: Date): Promise<boolean> {
    if (!ownerToken) return false;

    const result = await this._model
      .updateOne(this._activeOwnerFilter(ownerToken, now), {
        $set: { ownerToken: null, leaseExpiresAt: null },
      })
      .exec();

    return result.matchedCount === 1;
  }

  private _activeOwnerFilter(ownerToken: string, now: Date) {
    return {
      leaseKey: SUPPORT_RECOVERY_SINGLETON_KEY,
      ownerToken,
      leaseExpiresAt: { $gt: now },
    };
  }

  private _isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === SUPPORT_RECOVERY_DUPLICATE_KEY_CODE
    );
  }
}
