import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportMessageVisibility } from '../../../domain/enums/support.enums';
import { ISupportMessageRepository } from '../../../domain/interfaces/support-message-repository.interface';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import { SupportMessagePersistenceMapper } from '../mappers/support-message-persistence.mapper';
import { SupportMessageDocument, SupportMessageSchemaClass } from '../schemas/support-message.schema';
import { MongoSupportTransactionRunner } from '../services/mongo-support-transaction.runner';

@Injectable()
export class MongoSupportMessageRepository implements ISupportMessageRepository {
  constructor(
    @InjectModel(SupportMessageSchemaClass.name)
    private readonly _model: Model<SupportMessageDocument>,
  ) {}

  async create(message: SupportMessage, session?: SupportTransactionSession): Promise<SupportMessage> {
    const mongoSession = MongoSupportTransactionRunner.unwrapSession(session);
    const data = SupportMessagePersistenceMapper.toPersistence(message);
    const [saved] = await this._model.create([data], mongoSession ? { session: mongoSession } : undefined);
    return SupportMessagePersistenceMapper.toDomain(saved);
  }

  async findByTicketId(ticketId: string, includeInternalNotes: boolean): Promise<SupportMessage[]> {
    const query: Record<string, unknown> = includeInternalNotes
      ? { ticketId }
      : { ticketId, visibility: SupportMessageVisibility.PUBLIC };

    const docs = await this._model.find(query).sort({ createdAt: 1 }).exec();
    return SupportMessagePersistenceMapper.toDomainList(docs);
  }
}
