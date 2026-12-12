import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ISupportSupervisorAlertOccurrenceRepository } from '../../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import {
  SupportSupervisorAlertOccurrenceKey,
  SupportSupervisorAlertOccurrencePage,
  SupportSupervisorAlertOccurrenceRecord,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import {
  SUPPORT_OCCURRENCE_MONGO_DUPLICATE_KEY_CODE,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_SCAN_SORT,
} from '../constants/support-supervisor-alert-occurrence-persistence.constant';
import { SupportSupervisorAlertOccurrencePersistenceMapper } from '../mappers/support-supervisor-alert-occurrence-persistence.mapper';
import {
  SupportSupervisorAlertOccurrenceDocument,
  SupportSupervisorAlertOccurrenceSchemaClass,
} from '../schemas/support-supervisor-alert-occurrence.schema';
import { SupportTransactionRunner } from '../services/support-transaction.runner';

@Injectable()
export class SupportSupervisorAlertOccurrenceRepository implements ISupportSupervisorAlertOccurrenceRepository {
  constructor(
    @InjectModel(SupportSupervisorAlertOccurrenceSchemaClass.name)
    private readonly _model: Model<SupportSupervisorAlertOccurrenceDocument>,
  ) {}

  public async recordOccurrence(
    key: SupportSupervisorAlertOccurrenceKey,
    recordedAt: Date,
    session?: SupportTransactionSession,
  ): Promise<void> {
    const filter = SupportSupervisorAlertOccurrencePersistenceMapper.toIdentityFilter(key);
    const mongoSession = SupportTransactionRunner.unwrapSession(session);
    try {
      await this._model
        .updateOne(
          filter,
          { $setOnInsert: { ...filter, recordedAt: new Date(recordedAt) } },
          { upsert: true, runValidators: true, ...(mongoSession ? { session: mongoSession } : {}) },
        )
        .exec();
    } catch (error: unknown) {
      if (this._isDuplicateKeyError(error)) return;
      throw error;
    }
  }

  public async findByTicketId(ticketId: string): Promise<SupportSupervisorAlertOccurrenceRecord[]> {
    const documents = await this._model.find({ ticketId }).sort(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_SCAN_SORT).exec();
    return SupportSupervisorAlertOccurrencePersistenceMapper.toDomainList(documents);
  }

  public async findOccurrencesPage(
    limit: number,
    afterOccurrenceId?: string,
  ): Promise<SupportSupervisorAlertOccurrencePage> {
    if (
      !Number.isSafeInteger(limit) ||
      limit <= 0 ||
      (afterOccurrenceId && !Types.ObjectId.isValid(afterOccurrenceId))
    ) {
      return { occurrences: [], nextCursor: null };
    }

    const documents = await this._model
      .find(afterOccurrenceId ? { _id: { $gt: afterOccurrenceId } } : {})
      .sort(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_SCAN_SORT)
      .limit(limit)
      .exec();
    const occurrences = SupportSupervisorAlertOccurrencePersistenceMapper.toDomainList(documents);
    return {
      occurrences,
      nextCursor: occurrences.length === limit ? (occurrences.at(-1)?.id ?? null) : null,
    };
  }

  private _isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === SUPPORT_OCCURRENCE_MONGO_DUPLICATE_KEY_CODE
    );
  }
}
