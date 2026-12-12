import { SupportTicket } from '../entities/support-ticket.entity';
import { SupportRoutingPoolKey } from '../enums/support.enums';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_TICKET_REPOSITORY = 'SUPPORT_TICKET_REPOSITORY';

export interface SupportTicketAgingPage {
  readonly candidates: SupportTicket[];
  // Resume after this ID even when the current page contains no tickets due for aging
  readonly nextCursor: string | null;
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

export interface ISupportTicketSlaRepository extends ISupportTicketVersionWriter, ISupportTicketReader {}

export interface ISupportRoutingPoolTicketReader {
  findUnassignedForPool(poolKey: SupportRoutingPoolKey, limit: number): Promise<SupportTicket[]>;
}

export interface ISupportTicketRepository
  extends ISupportTicketLifecycleSweepRepository, ISupportTicketSlaRepository, ISupportRoutingPoolTicketReader {
  create(ticket: SupportTicket, session?: SupportTransactionSession): Promise<SupportTicket>;
  findByTicketCode(ticketCode: string): Promise<SupportTicket | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<SupportTicket | null>;
  countActiveByUserId(userId: string): Promise<number>;
  findDueForFirstResponseBreach(now: Date, limit: number): Promise<SupportTicket[]>;
  findDueForResolutionBreach(now: Date, limit: number): Promise<SupportTicket[]>;
  findUnassignedForAgingSweep(limit: number, afterTicketId?: string): Promise<SupportTicketAgingPage>;
  findActiveAssignedToAdmin(adminId: string): Promise<SupportTicket[]>;
  findPendingClassification(limit: number): Promise<SupportTicket[]>;
  assignUnassignedAtomically(
    ticket: SupportTicket,
    expectedVersion: number,
    session: SupportTransactionSession,
  ): Promise<SupportTicket>;
}
