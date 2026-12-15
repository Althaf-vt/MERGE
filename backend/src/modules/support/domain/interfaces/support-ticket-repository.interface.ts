import { SupportTicket } from '../entities/support-ticket.entity';
import { SupportRoutingPoolKey } from '../enums/support.enums';
import { SupportRoutingPosition } from './support-routing-position.types';
import { SupportTransactionSession } from './support-transaction.interface';
import {
  AdminSupportQueueViewCounts,
  SupportAdminQueueCountQuery,
  SupportAdminTicketPageQuery,
  SupportTicketOperationalMetrics,
  SupportTicketOperationalMetricsQuery,
  SupportTicketPage,
  SupportUserTicketPageQuery,
} from './support-ticket.types';

export const SUPPORT_TICKET_REPOSITORY = 'SUPPORT_TICKET_REPOSITORY';

export interface SupportDashboardMetricsSnapshot {
  readonly openTickets: number;
  readonly unassignedTickets: number;
  readonly slaBreachedTickets: number;
}

export interface SupportTicketIdPage {
  readonly candidates: SupportTicket[];
  // Resume after this ID even when no candidate on the page produces work.
  readonly nextCursor: string | null;
}

export interface SupportTicketDatedCursor {
  readonly sortAt: Date;
  readonly ticketId: string;
}

export interface SupportTicketDatedPage {
  readonly candidates: SupportTicket[];
  readonly nextCursor: SupportTicketDatedCursor | null;
}

interface ISupportTicketVersionWriter {
  saveWithOptimisticLock(
    ticket: SupportTicket,
    expectedVersion: number,
    session?: SupportTransactionSession,
  ): Promise<SupportTicket>;
}

export interface ISupportTicketLifecycleSweepRepository extends ISupportTicketVersionWriter {
  findWaitingForUserAutoResolve(cutoffDate: Date, limit: number): Promise<SupportTicket[]>;
  findResolvedForAutoClose(cutoffDate: Date, limit: number): Promise<SupportTicket[]>;
}

export interface ISupportTicketReader {
  findById(ticketId: string, session?: SupportTransactionSession): Promise<SupportTicket | null>;
}

export interface ISupportVersionedTicketRepository extends ISupportTicketVersionWriter, ISupportTicketReader {}

export interface ISupportAssignedTicketReader {
  findNonTerminalAssignedToAdmin(adminId: string): Promise<SupportTicket[]>;
}

export interface ISupportTicketRequeueRepository
  extends ISupportAssignedTicketReader, ISupportVersionedTicketRepository {}

export interface SupportRoutingPoolTicketPage {
  readonly candidates: SupportTicket[];
  readonly nextPosition: SupportRoutingPosition | null;
}

export interface ISupportRoutingPoolTicketReader {
  findUnassignedPageForPool(
    poolKey: SupportRoutingPoolKey,
    limit: number,
    after?: SupportRoutingPosition,
  ): Promise<SupportRoutingPoolTicketPage>;
}

export interface ISupportTicketRecoveryReader {
  findPendingClassification(limit: number, after?: SupportTicketDatedCursor): Promise<SupportTicketDatedPage>;
  findDueForFirstResponseBreach(
    now: Date,
    limit: number,
    after?: SupportTicketDatedCursor,
  ): Promise<SupportTicketDatedPage>;
  findDueForResolutionBreach(
    now: Date,
    limit: number,
    after?: SupportTicketDatedCursor,
  ): Promise<SupportTicketDatedPage>;
  findUnassignedForAgingSweep(limit: number, afterTicketId?: string): Promise<SupportTicketIdPage>;
  findSupervisorAlertRecoveryCandidates(limit: number, afterTicketId?: string): Promise<SupportTicketIdPage>;
}

export interface ISupportTicketRepository
  extends
    ISupportTicketLifecycleSweepRepository,
    ISupportTicketRequeueRepository,
    ISupportRoutingPoolTicketReader,
    ISupportTicketRecoveryReader {
  create(ticket: SupportTicket, session?: SupportTransactionSession): Promise<SupportTicket>;
  findByTicketCode(ticketCode: string): Promise<SupportTicket | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<SupportTicket | null>;
  countActiveByUserId(userId: string): Promise<number>;
  countActiveByRequesterEmail(requesterEmail: string): Promise<number>;
  findUserPage(query: SupportUserTicketPageQuery): Promise<SupportTicketPage<SupportTicket>>;
  findAdminQueuePage(query: SupportAdminTicketPageQuery): Promise<SupportTicketPage<SupportTicket>>;
  countAdminQueueViews(query: SupportAdminQueueCountQuery): Promise<AdminSupportQueueViewCounts>;
  getOperationalMetrics(query: SupportTicketOperationalMetricsQuery): Promise<SupportTicketOperationalMetrics>;
  getDashboardMetrics(): Promise<SupportDashboardMetricsSnapshot>;
  findActiveAssignedToAdmin(adminId: string): Promise<SupportTicket[]>;
  assignUnassignedAtomically(
    ticket: SupportTicket,
    expectedVersion: number,
    session: SupportTransactionSession,
  ): Promise<SupportTicket>;
}
