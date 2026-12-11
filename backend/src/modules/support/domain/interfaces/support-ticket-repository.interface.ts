import { SupportTicket } from '../entities/support-ticket.entity';
import { SupportRoutingPoolKey } from '../enums/support.enums';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_TICKET_REPOSITORY = 'SUPPORT_TICKET_REPOSITORY';

export interface ISupportTicketLifecycleSweepRepository {
  findWaitingForUserAutoResolve(cutoffDate: Date, limit: number): Promise<SupportTicket[]>;
  findResolvedForAutoClose(cutoffDate: Date, limit: number): Promise<SupportTicket[]>;
  saveWithOptimisticLock(
    ticket: SupportTicket,
    expectedVersion: number,
    session?: SupportTransactionSession,
  ): Promise<SupportTicket>;
}

export interface ISupportTicketRepository extends ISupportTicketLifecycleSweepRepository {
  create(ticket: SupportTicket, session?: SupportTransactionSession): Promise<SupportTicket>;
  findById(ticketId: string, session?: SupportTransactionSession): Promise<SupportTicket | null>;
  findByTicketCode(ticketCode: string): Promise<SupportTicket | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<SupportTicket | null>;
  countActiveByUserId(userId: string): Promise<number>;
  findUnassignedForPool(poolKey: SupportRoutingPoolKey, limit: number): Promise<SupportTicket[]>;
  findUnassignedForAgingSweep(limit: number): Promise<SupportTicket[]>;
  findActiveAssignedToAdmin(adminId: string): Promise<SupportTicket[]>;
  findPendingClassification(limit: number): Promise<SupportTicket[]>;
  assignUnassignedAtomically(
    ticket: SupportTicket,
    expectedVersion: number,
    session: SupportTransactionSession,
  ): Promise<SupportTicket>;
}
