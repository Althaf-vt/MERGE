import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, QueryFilter, Types } from 'mongoose';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import {
  SUPPORT_ACTIVE_USER_TICKET_STATUSES,
  SUPPORT_CAPACITY_CONSUMING_STATUSES,
  SUPPORT_PAGINATION_DEFAULTS,
} from '../../../domain/constants/support.constants';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AdminSupportQueueView,
  ClassificationStatus,
  SupportRoutingPoolKey,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import {
  ISupportTicketRepository,
  SupportDashboardMetricsSnapshot,
  SupportRoutingPoolTicketPage,
  SupportTicketDatedCursor,
  SupportTicketDatedPage,
  SupportTicketIdPage,
} from '../../../domain/interfaces/support-ticket-repository.interface';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import {
  AdminSupportQueueViewCounts,
  SupportAdminQueueCountQuery,
  SupportAdminTicketPageQuery,
  SupportTicketOperationalMetrics,
  SupportTicketOperationalMetricsQuery,
  SupportTicketPage,
  SupportTicketPageQuery,
  SupportUserTicketPageQuery,
} from '../../../domain/interfaces/support-ticket.types';
import { SupportTransactionSession } from '../../../domain/interfaces/support-transaction.interface';
import {
  SUPPORT_AUTO_CLOSURE_SORT,
  SUPPORT_AUTO_RESOLUTION_SORT,
} from '../constants/support-ticket-lifecycle.constant';
import {
  SUPPORT_ALERT_RECOVERY_FILTER,
  SUPPORT_ALERT_RECOVERY_SORT,
  SUPPORT_CLASSIFICATION_RECOVERY_FILTER,
} from '../constants/support-ticket-recovery.constant';
import { SUPPORT_ROUTING_QUEUE_SORT } from '../constants/support-ticket-routing.constant';
import {
  SUPPORT_AGING_CURSOR_SORT,
  SUPPORT_AGING_PENDING_FILTER,
  SUPPORT_FIRST_RESPONSE_PENDING_FILTER,
  SUPPORT_RESOLUTION_PENDING_FILTER,
  SUPPORT_SLA_MONITORING_FILTER,
} from '../constants/support-ticket-sla.constant';
import { SUPPORT_USER_TICKET_SORT } from '../constants/support-ticket-query.constant';
import {
  SupportTicketOperationalSnapshotAggregation,
  SupportTicketMetricsAggregation,
  SupportTicketPersistenceMapper,
} from '../mappers/support-ticket-persistence.mapper';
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
    const data = SupportTicketPersistenceMapper.toCreatePersistence(ticket);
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

  async countActiveByRequesterEmail(requesterEmail: string): Promise<number> {
    const normalizedEmail = requesterEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.REQUESTER_EMAIL_REQUIRED);
    }
    return this._model
      .countDocuments({ requesterEmail: normalizedEmail, status: { $in: SUPPORT_ACTIVE_USER_TICKET_STATUSES } })
      .exec();
  }

  async findUserPage(query: SupportUserTicketPageQuery): Promise<SupportTicketPage<SupportTicket>> {
    this._assertValidPage(query);
    const userId = query.userId.trim();
    if (!userId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.USER_ID_REQUIRED);
    }
    return this._findPage(SupportTicketPersistenceMapper.toUserTicketFilter(userId), query, SUPPORT_USER_TICKET_SORT);
  }

  async findAdminQueuePage(query: SupportAdminTicketPageQuery): Promise<SupportTicketPage<SupportTicket>> {
    this._assertValidPage(query);
    if (
      (query.view === AdminSupportQueueView.ASSIGNED_ACTIVE || query.view === AdminSupportQueueView.WAITING_FOR_USER) &&
      !query.adminId?.trim()
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ADMIN_ID_REQUIRED);
    }
    const filter = SupportTicketPersistenceMapper.toAdminQueueFilter({
      ...query,
      adminId: query.adminId?.trim() || null,
    });
    return this._findPage(filter, query, SUPPORT_ROUTING_QUEUE_SORT);
  }

  async countAdminQueueViews(query: SupportAdminQueueCountQuery): Promise<AdminSupportQueueViewCounts> {
    const normalizedAdminId = query.adminId?.trim() || null;
    const views = Object.values(AdminSupportQueueView).filter((view) => {
      if (view === AdminSupportQueueView.NEEDS_MANUAL_TRIAGE && !query.canTriage) return false;
      if (view === AdminSupportQueueView.ESCALATED_SAFETY && !query.canReviewSafety) return false;
      if (
        (view === AdminSupportQueueView.ASSIGNED_ACTIVE || view === AdminSupportQueueView.WAITING_FOR_USER) &&
        !normalizedAdminId
      ) {
        return false;
      }
      return true;
    });

    const entries = await Promise.all(
      views.map(async (view) => {
        const filter = SupportTicketPersistenceMapper.toAdminQueueFilter({
          ...query,
          adminId: normalizedAdminId,
          view,
          page: 1,
          limit: 1,
        });
        const count = await this._model.countDocuments(filter).exec();
        return [view, count] as const;
      }),
    );

    return Object.fromEntries(entries);
  }

  async getOperationalMetrics(query: SupportTicketOperationalMetricsQuery): Promise<SupportTicketOperationalMetrics> {
    if (
      !Number.isFinite(query.from.getTime()) ||
      !Number.isFinite(query.to.getTime()) ||
      !Number.isFinite(query.asOf.getTime()) ||
      query.from >= query.to
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SUPPORT_ERROR_MESSAGES.INVALID_SUPPORT_TICKET_METRICS_RANGE,
      );
    }

    const reportingPipeline: PipelineStage[] = [
      { $match: { createdAt: { $gte: query.from, $lt: query.to } } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalTicketCount: { $sum: 1 },
                slaBreachCount: { $sum: { $cond: [{ $eq: ['$sla.slaBreached', true] }, 1, 0] } },
                humanOverrideCount: {
                  $sum: { $cond: [{ $ne: ['$classification.triagedByAdminId', null] }, 1, 0] },
                },
                reopenedTicketCount: {
                  $sum: { $cond: [{ $ne: ['$reopenedAt', null] }, 1, 0] },
                },
              },
            },
            { $project: { _id: 0 } },
          ],
          responseTimes: [
            {
              $group: {
                _id: {
                  priority: '$priority',
                  category: { $ifNull: ['$classification.category', null] },
                },
                firstResponseCount: {
                  $sum: { $cond: [{ $ne: ['$sla.firstRespondedAt', null] }, 1, 0] },
                },
                averageFirstResponseTimeMs: {
                  $avg: {
                    $cond: [
                      { $ne: ['$sla.firstRespondedAt', null] },
                      { $subtract: ['$sla.firstRespondedAt', '$createdAt'] },
                      null,
                    ],
                  },
                },
                resolutionCount: { $sum: { $cond: [{ $ne: ['$resolvedAt', null] }, 1, 0] } },
                averageResolutionTimeMs: {
                  $avg: {
                    $cond: [{ $ne: ['$resolvedAt', null] }, { $subtract: ['$resolvedAt', '$createdAt'] }, null],
                  },
                },
              },
            },
            { $sort: { '_id.priority': 1, '_id.category': 1 } },
          ],
        },
      },
    ];
    const snapshotPipeline: PipelineStage[] = [
      { $match: { status: { $in: SUPPORT_ACTIVE_USER_TICKET_STATUSES } } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                activeEscalationCount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $in: ['$status', SUPPORT_ACTIVE_USER_TICKET_STATUSES] },
                          {
                            $or: [{ $eq: ['$priority', TicketPriority.P0] }, { $eq: ['$isEscalated', true] }],
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                unassignedBacklogCount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$assignment.status', TicketAssignmentStatus.UNASSIGNED] },
                          { $eq: ['$status', TicketStatus.OPEN] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                oldestWaitingTicketAgeMs: {
                  $max: {
                    $cond: [
                      {
                        $in: ['$status', [TicketStatus.WAITING_FOR_USER, TicketStatus.WAITING_FOR_INTERNAL]],
                      },
                      { $max: [0, { $subtract: [query.asOf, '$lastMessageAt'] }] },
                      null,
                    ],
                  },
                },
                classificationPendingCount: {
                  $sum: { $cond: [{ $eq: ['$classification.status', ClassificationStatus.PENDING] }, 1, 0] },
                },
                manualTriageCount: {
                  $sum: {
                    $cond: [{ $eq: ['$classification.status', ClassificationStatus.NEEDS_MANUAL_TRIAGE] }, 1, 0],
                  },
                },
              },
            },
            { $project: { _id: 0 } },
          ],
          activeWorkloadByAdmin: [
            {
              $match: {
                'assignment.status': TicketAssignmentStatus.ASSIGNED,
                'assignment.assignedTo': { $type: 'string' },
                status: { $in: SUPPORT_CAPACITY_CONSUMING_STATUSES },
              },
            },
            {
              $group: {
                _id: '$assignment.assignedTo',
                activeCount: { $sum: 1 },
              },
            },
            { $project: { _id: 0, adminId: '$_id', activeCount: 1 } },
            { $sort: { activeCount: -1, adminId: 1 } },
          ],
        },
      },
    ];
    const [metrics, snapshot] = await Promise.all([
      this._model.aggregate<SupportTicketMetricsAggregation>(reportingPipeline).exec(),
      this._model.aggregate<SupportTicketOperationalSnapshotAggregation>(snapshotPipeline).exec(),
    ]);
    return SupportTicketPersistenceMapper.toOperationalMetrics(metrics[0], snapshot[0]);
  }

  private _assertValidPage(query: SupportTicketPageQuery): void {
    if (
      !Number.isSafeInteger(query.page) ||
      query.page < 1 ||
      !Number.isSafeInteger(query.limit) ||
      query.limit < 1 ||
      query.limit > SUPPORT_PAGINATION_DEFAULTS.MAX_LIMIT ||
      query.page - 1 > Math.floor(Number.MAX_SAFE_INTEGER / query.limit)
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_SUPPORT_TICKET_PAGE);
    }
  }

  private async _findPage(
    filter: QueryFilter<SupportTicketDocument>,
    query: SupportTicketPageQuery,
    sort: Readonly<Record<string, 1 | -1>>,
  ): Promise<SupportTicketPage<SupportTicket>> {
    const skip = (query.page - 1) * query.limit;
    const [docs, total] = await Promise.all([
      this._model.find(filter).sort(sort).skip(skip).limit(query.limit).exec(),
      this._model.countDocuments(filter).exec(),
    ]);
    return {
      items: SupportTicketPersistenceMapper.toDomainList(docs),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async findUnassignedPageForPool(
    poolKey: SupportRoutingPoolKey,
    limit: number,
    after?: SupportRoutingPosition,
  ): Promise<SupportRoutingPoolTicketPage> {
    if (!Number.isSafeInteger(limit) || limit <= 0) {
      return { candidates: [], nextPosition: null };
    }
    if (after && !Types.ObjectId.isValid(after.ticketId)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_ROUTING_POSITION);
    }

    const filter = SupportTicketPersistenceMapper.toRoundRobinContinuationFilter(poolKey, after);
    const docs = await this._model.find(filter).sort(SUPPORT_ROUTING_QUEUE_SORT).limit(limit).exec();
    const candidates = SupportTicketPersistenceMapper.toDomainList(docs);
    const lastDoc = docs.length === limit ? docs.at(-1) : undefined;
    return {
      candidates,
      nextPosition: lastDoc ? SupportTicketPersistenceMapper.toRoutingPosition(lastDoc) : null,
    };
  }

  async findDueForFirstResponseBreach(
    now: Date,
    limit: number,
    after?: SupportTicketDatedCursor,
  ): Promise<SupportTicketDatedPage> {
    return this._findRecoveryPageByDate(
      {
        ...SUPPORT_SLA_MONITORING_FILTER,
        ...SUPPORT_FIRST_RESPONSE_PENDING_FILTER,
        'sla.firstResponseDueAt': { $lte: now },
      },
      'sla.firstResponseDueAt',
      limit,
      after,
      (ticket) => ticket.sla.firstResponseDueAt,
    );
  }

  async findDueForResolutionBreach(
    now: Date,
    limit: number,
    after?: SupportTicketDatedCursor,
  ): Promise<SupportTicketDatedPage> {
    return this._findRecoveryPageByDate(
      { ...SUPPORT_SLA_MONITORING_FILTER, ...SUPPORT_RESOLUTION_PENDING_FILTER, 'sla.resolutionDueAt': { $lte: now } },
      'sla.resolutionDueAt',
      limit,
      after,
      (ticket) => ticket.sla.resolutionDueAt,
    );
  }

  async findUnassignedForAgingSweep(limit: number, afterTicketId?: string): Promise<SupportTicketIdPage> {
    return this._findRecoveryPageById(SUPPORT_AGING_PENDING_FILTER, SUPPORT_AGING_CURSOR_SORT, limit, afterTicketId);
  }

  async findSupervisorAlertRecoveryCandidates(limit: number, afterTicketId?: string): Promise<SupportTicketIdPage> {
    return this._findRecoveryPageById(SUPPORT_ALERT_RECOVERY_FILTER, SUPPORT_ALERT_RECOVERY_SORT, limit, afterTicketId);
  }

  private async _findRecoveryPageById(
    filter: QueryFilter<SupportTicketDocument>,
    sort: Readonly<Record<string, 1>>,
    limit: number,
    afterTicketId?: string,
  ): Promise<SupportTicketIdPage> {
    const candidates = await this._findRecoveryCandidates(
      { ...filter, ...(afterTicketId ? { _id: { $gt: afterTicketId } } : {}) },
      sort,
      limit,
    );
    return {
      candidates,
      nextCursor: candidates.length === limit ? (candidates.at(-1)?.id ?? null) : null,
    };
  }

  private async _findRecoveryPageByDate(
    filter: QueryFilter<SupportTicketDocument>,
    dateField: string,
    limit: number,
    after: SupportTicketDatedCursor | undefined,
    readDate: (ticket: SupportTicket) => Date,
  ): Promise<SupportTicketDatedPage> {
    const pageFilter: QueryFilter<SupportTicketDocument> = after
      ? {
          $and: [
            filter,
            {
              $or: [
                { [dateField]: { $gt: after.sortAt } },
                { [dateField]: after.sortAt, _id: { $gt: after.ticketId } },
              ],
            },
          ],
        }
      : filter;
    const candidates = await this._findRecoveryCandidates(pageFilter, { [dateField]: 1, _id: 1 }, limit);
    const last = candidates.length === limit ? candidates.at(-1) : undefined;
    return { candidates, nextCursor: last?.id ? { sortAt: readDate(last), ticketId: last.id } : null };
  }

  private async _findRecoveryCandidates(
    filter: QueryFilter<SupportTicketDocument>,
    sort: Readonly<Record<string, 1>>,
    limit: number,
  ): Promise<SupportTicket[]> {
    if (!Number.isSafeInteger(limit) || limit <= 0) return [];
    const docs = await this._model.find(filter).sort(sort).limit(limit).exec();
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

  async findNonTerminalAssignedToAdmin(adminId: string): Promise<SupportTicket[]> {
    const docs = await this._model
      .find({
        'assignment.assignedTo': adminId,
        status: { $in: SUPPORT_ACTIVE_USER_TICKET_STATUSES },
      })
      .exec();
    return SupportTicketPersistenceMapper.toDomainList(docs);
  }

  async findPendingClassification(limit: number, after?: SupportTicketDatedCursor): Promise<SupportTicketDatedPage> {
    return this._findRecoveryPageByDate(
      SUPPORT_CLASSIFICATION_RECOVERY_FILTER,
      'createdAt',
      limit,
      after,
      (ticket) => ticket.createdAt,
    );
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

  async getDashboardMetrics(): Promise<SupportDashboardMetricsSnapshot> {
    const activeTicketFilter = {
      status: { $nin: [TicketStatus.RESOLVED, TicketStatus.CLOSED] },
    };

    const [openTickets, unassignedTickets, slaBreachedTickets] = await Promise.all([
      this._model.countDocuments(activeTicketFilter).exec(),
      this._model
        .countDocuments({
          ...activeTicketFilter,
          'assignment.status': TicketAssignmentStatus.UNASSIGNED,
        })
        .exec(),
      this._model
        .countDocuments({
          ...activeTicketFilter,
          'sla.slaBreached': true,
        })
        .exec(),
    ]);

    return {
      openTickets,
      unassignedTickets,
      slaBreachedTickets,
    };
  }
}
