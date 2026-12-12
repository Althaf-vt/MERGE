import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ISupportSupervisorAlertRecoveryReader,
  ISupportSupervisorAlertRepository,
} from '../../../domain/interfaces/support-supervisor-alert-repository.interface';
import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertPendingPage,
  SupportSupervisorAlertPendingQuery,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import {
  SUPPORT_SUPERVISOR_ALERT_PENDING_SORT,
  SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED,
} from '../constants/support-supervisor-alert-persistence.constant';
import { SupportSupervisorAlertPersistenceMapper } from '../mappers/support-supervisor-alert-persistence.mapper';
import {
  SupportSupervisorAlertDocument,
  SupportSupervisorAlertSchemaClass,
} from '../schemas/support-supervisor-alert.schema';

@Injectable()
export class SupportSupervisorAlertRepository
  implements ISupportSupervisorAlertRepository, ISupportSupervisorAlertRecoveryReader
{
  constructor(
    @InjectModel(SupportSupervisorAlertSchemaClass.name) private readonly _model: Model<SupportSupervisorAlertDocument>,
  ) {}

  public async ensureDelivery(key: SupportSupervisorAlertDeliveryKey): Promise<void> {
    const filter = SupportSupervisorAlertPersistenceMapper.toDeliveryFilter(key);
    await this._model
      .updateOne(
        filter,
        {
          $setOnInsert: { ...SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED, claimToken: null, claimExpiresAt: null },
        },
        { upsert: true, runValidators: true },
      )
      .exec();
  }

  public async hasDelivery(key: SupportSupervisorAlertDeliveryKey): Promise<boolean> {
    const delivery = await this._model.exists(SupportSupervisorAlertPersistenceMapper.toDeliveryFilter(key));
    return delivery !== null;
  }

  public async hasOutstandingDelivery(key: SupportSupervisorAlertDeliveryKey): Promise<boolean> {
    const delivery = await this._model
      .findOne(SupportSupervisorAlertPersistenceMapper.toDeliveryFilter(key), { acknowledgedAt: 1 })
      .lean()
      .exec();
    return !delivery || delivery.acknowledgedAt === null;
  }

  public async findPendingDeliveries({
    now,
    limit,
    afterDeliveryId,
    ticketId,
  }: SupportSupervisorAlertPendingQuery): Promise<SupportSupervisorAlertPendingPage> {
    if (!Number.isSafeInteger(limit) || limit <= 0 || (afterDeliveryId && !Types.ObjectId.isValid(afterDeliveryId))) {
      return { deliveries: [], nextCursor: null };
    }
    const documents = await this._model
      .find({
        ...this._claimableAt(now),
        ...(ticketId === undefined ? {} : { ticketId }),
        ...(afterDeliveryId ? { _id: { $gt: afterDeliveryId } } : {}),
      })
      .sort(SUPPORT_SUPERVISOR_ALERT_PENDING_SORT)
      .limit(limit)
      .exec();

    const deliveries = SupportSupervisorAlertPersistenceMapper.toPendingDeliveryList(documents);
    return { deliveries, nextCursor: deliveries.length === limit ? (deliveries.at(-1)?.id ?? null) : null };
  }

  public async claimDelivery(
    key: SupportSupervisorAlertDeliveryKey,
    now: Date,
    claimExpiresAt: Date,
  ): Promise<string | null> {
    if (!(claimExpiresAt > now)) return null;
    const claimToken = randomUUID();
    const result = await this._model
      .updateOne(
        {
          ...SupportSupervisorAlertPersistenceMapper.toDeliveryFilter(key),
          ...this._claimableAt(now),
        },
        { $set: { claimToken, claimExpiresAt } },
      )
      .exec();
    return result.modifiedCount === 1 ? claimToken : null;
  }

  public async acknowledgeDelivery(
    key: SupportSupervisorAlertDeliveryKey,
    claimToken: string,
    acknowledgedAt: Date,
  ): Promise<boolean> {
    if (!claimToken) return false;
    const result = await this._model
      .updateOne(
        {
          ...SupportSupervisorAlertPersistenceMapper.toDeliveryFilter(key),
          ...SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED,
          claimToken,
        },
        { $set: { acknowledgedAt, claimToken: null, claimExpiresAt: null } },
      )
      .exec();
    return result.modifiedCount === 1;
  }

  private _claimableAt(now: Date) {
    return {
      ...SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED,
      $or: [{ claimExpiresAt: null }, { claimExpiresAt: { $lte: now } }],
    };
  }
}
