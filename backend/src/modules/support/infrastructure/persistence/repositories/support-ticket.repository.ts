import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import {
  SUPPORT_ACTIVE_USER_TICKET_STATUSES,
  SUPPORT_CAPACITY_CONSUMING_STATUSES,
} from '../../../domain/constants/support.constants';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  ClassificationStatus,
  SupportRoutingPoolKey,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import { ISupportTicketRepository } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import {
  SUPPORT_AUTO_CLOSURE_SORT,
  SUPPORT_AUTO_RESOLUTION_SORT,
} from '../constants/support-ticket-lifecycle.constant';
import { SUPPORT_ROUTING_QUEUE_SORT } from '../constants/support-ticket-routing.constant';
import { SupportTicketPersistenceMapper } from '../mappers/support-ticket-persistence.mapper';
import { SupportTicketDocument, SupportTicketSchemaClass } from '../schemas/support-ticket.schema';
import { SupportTransactionRunner } from '../services/support-transaction.runner';

@Injectable()
export class SupportTicketRepository implements ISupportTicketRepository {
  constructor(
    @InjectModel(SupportTicketSchemaClass.name)
    private readonly _model: Model<SupportTicketDocument>,
  ) {}

  async create(ticket: SupportTicket, session?: SupportTransactionSession): Promise<SupportTicket> {
    const mongoSession = SupportTransactionRunner.unwrapSession(session);
    const data = SupportTicketPersistenceMapper.toPersistence(ticket);
    const [saved] = await this._model.create([data], mongoSession ? { session: mongoSession } : undefined);
    return SupportTicketPersistenceMapper.toDomain(saved);
  }

  async findById(ticketId: string, session?: SupportTransactionSession): Promise<SupportTicket | null> {
    if (!Types.ObjectId.isValid(ticketId)) return null;
    const mongoSession = SupportTransactionRunner.unwrapSession(session);
    const doc = await this._model.findById(ticketId, null, mongoSession ? { session: mongoSession } : undefined).exec();
    return doc ? SupportTicketPersistenceMapper.toDomain(doc) : null;
  }

  async findByTicketCode(ticketCode: string): Promise<SupportTicket | null> {
    const doc = await this._model.findOne({ ticketCode: ticketCode.trim() }).exec();
    return doc ? SupportTicketPersistenceMapper.toDomain(doc) : null;
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<SupportTicket | null> {
    const doc = await this._model.findOne({ idempotencyKey: idempotencyKey.trim() }).exec();
    return doc ? SupportTicketPersistenceMapper.toDomain(doc) : null;
  }

  async countActiveByUserId(userId: string): Promise<number> {
    return this._model.countDocuments({ userId, status: { $in: SUPPORT_ACTIVE_USER_TICKET_STATUSES } }).exec();
  }

  async findUnassignedForPool(poolKey: SupportRoutingPoolKey, limit: number): Promise<SupportTicket[]> {
    const docs = await this._model
      .find(SupportTicketPersistenceMapper.toRoundRobinCandidatesFilter(poolKey))
      .sort(SUPPORT_ROUTING_QUEUE_SORT)
      .limit(limit)
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async findUnassignedForAgingSweep(limit: number): Promise<SupportTicket[]> {
    const docs = await this._model
      .find({
        'assignment.status': TicketAssignmentStatus.UNASSIGNED,
        status: TicketStatus.OPEN,
        priority: { $ne: TicketPriority.P0 },
        'sla.slaFlags.agedAt': null,
      })
      .limit(limit)
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async findWaitingForUserAutoResolve(cutoffDate: Date, limit: number): Promise<SupportTicket[]> {
    const docs = await this._model
      .find({ status: TicketStatus.WAITING_FOR_USER, lastMessageAt: { $lte: cutoffDate } })
      .sort(SUPPORT_AUTO_RESOLUTION_SORT)
      .limit(limit)
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async findResolvedForAutoClose(cutoffDate: Date, limit: number): Promise<SupportTicket[]> {
    const docs = await this._model
      .find({ status: TicketStatus.RESOLVED, resolvedAt: { $lte: cutoffDate } })
      .sort(SUPPORT_AUTO_CLOSURE_SORT)
      .limit(limit)
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async findActiveAssignedToAdmin(adminId: string): Promise<SupportTicket[]> {
    const docs = await this._model
      .find({
        'assignment.assignedTo': adminId,
        status: { $in: SUPPORT_CAPACITY_CONSUMING_STATUSES },
      })
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async findPendingClassification(limit: number): Promise<SupportTicket[]> {
    const docs = await this._model
      .find({ 'classification.status': ClassificationStatus.PENDING })
      .sort({ createdAt: 1 })
      .limit(limit)
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async saveWithOptimisticLock(
    ticket: SupportTicket,
    expectedVersion: number,
    session?: SupportTransactionSession,
  ): Promise<SupportTicket> {
    if (!ticket.id || !Types.ObjectId.isValid(ticket.id)) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    const mongoSession = SupportTransactionRunner.unwrapSession(session);
    const updateFields = SupportTicketPersistenceMapper.toOptimisticUpdateFields(ticket);
    const updated = await this._model
      .findOneAndUpdate(
        { _id: ticket.id, version: expectedVersion },
        { $set: updateFields, $inc: { version: 1 } },
        { returnDocument: 'after', ...(mongoSession ? { session: mongoSession } : {}) },
      )
      .exec();

    if (!updated) {
      throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT);
    }
    return SupportTicketPersistenceMapper.toDomain(updated);
  }

  async assignUnassignedAtomically(
    ticket: SupportTicket,
    expectedVersion: number,
    session: SupportTransactionSession,
  ): Promise<SupportTicket> {
    if (!ticket.id || !Types.ObjectId.isValid(ticket.id)) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    const mongoSession = SupportTransactionRunner.unwrapSession(session);
    const roundRobinPool = ticket.getAssignedRoundRobinRoutingPool();
    const assignmentFilter = roundRobinPool
      ? SupportTicketPersistenceMapper.toRoundRobinCandidatesFilter(roundRobinPool)
      : {
          'assignment.status': TicketAssignmentStatus.UNASSIGNED,
          status: { $nin: [TicketStatus.RESOLVED, TicketStatus.CLOSED] },
        };
    const updateFields = roundRobinPool
      ? SupportTicketPersistenceMapper.toAssignmentUpdateFields(ticket)
      : SupportTicketPersistenceMapper.toOptimisticUpdateFields(ticket);
    const updated = await this._model
      .findOneAndUpdate(
        { _id: ticket.id, version: expectedVersion, ...assignmentFilter },
        { $set: updateFields, $inc: { version: 1 } },
        { returnDocument: 'after', session: mongoSession },
      )
      .exec();

    if (!updated) {
      throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT);
    }
    return SupportTicketPersistenceMapper.toDomain(updated);
  }
}
