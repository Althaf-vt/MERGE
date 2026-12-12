import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportMessageVisibility } from '../../../domain/enums/support.enums';
import { ISupportMessageRepository } from '../../../domain/interfaces/support-message-repository.interface';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import { SupportMessagePersistenceMapper } from '../mappers/support-message-persistence.mapper';
import { SupportMessageDocument, SupportMessageSchemaClass } from '../schemas/support-message.schema';
import { SupportTransactionRunner } from '../services/support-transaction.runner';

@Injectable()
export class SupportMessageRepository implements ISupportMessageRepository {
  constructor(
    @InjectModel(SupportMessageSchemaClass.name)
    private readonly _model: Model<SupportMessageDocument>,
  ) {}

  async create(message: SupportMessage, session?: SupportTransactionSession): Promise<SupportMessage> {
    const mongoSession = SupportTransactionRunner.unwrapSession(session);
    const data = SupportMessagePersistenceMapper.toPersistence(message);
    const [saved] = await this._model.create([data], mongoSession ? { session: mongoSession } : undefined);
    return SupportMessagePersistenceMapper.toDomain(saved);
  }

  async findByIdForTicket(messageId: string, ticketId: string): Promise<SupportMessage | null> {
    if (!Types.ObjectId.isValid(messageId)) return null;
    const doc = await this._model.findOne({ _id: new Types.ObjectId(messageId), ticketId }).exec();
    return doc ? SupportMessagePersistenceMapper.toDomain(doc) : null;
  }

  async findByTicketId(ticketId: string, includeInternalNotes: boolean): Promise<SupportMessage[]> {
    const query: Record<string, unknown> = includeInternalNotes
      ? { ticketId }
      : { ticketId, visibility: SupportMessageVisibility.PUBLIC };

    const docs = await this._model.find(query).sort({ createdAt: 1 }).exec();
    return SupportMessagePersistenceMapper.toDomainList(docs);
  }
}
