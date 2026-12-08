import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { ISupportTicketActivityRepository } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import { SupportTicketActivityPersistenceMapper } from '../mappers/support-ticket-activity-persistence.mapper';
import {
  SupportTicketActivityDocument,
  SupportTicketActivitySchemaClass,
} from '../schemas/support-ticket-activity.schema';
import { MongoSupportTransactionRunner } from '../services/mongo-support-transaction.runner';

@Injectable()
export class MongoSupportTicketActivityRepository implements ISupportTicketActivityRepository {
  constructor(
    @InjectModel(SupportTicketActivitySchemaClass.name)
    private readonly _model: Model<SupportTicketActivityDocument>,
  ) {}

  async append(activity: SupportTicketActivity, session?: SupportTransactionSession): Promise<SupportTicketActivity> {
    const mongoSession = MongoSupportTransactionRunner.unwrapSession(session);
    const data = SupportTicketActivityPersistenceMapper.toPersistence(activity);
    const [saved] = await this._model.create([data], mongoSession ? { session: mongoSession } : undefined);
    return SupportTicketActivityPersistenceMapper.toDomain(saved);
  }

  async findByTicketId(ticketId: string): Promise<SupportTicketActivity[]> {
    const docs = await this._model.find({ ticketId }).sort({ createdAt: 1 }).exec();
    return SupportTicketActivityPersistenceMapper.toDomainList(docs);
  }
}
