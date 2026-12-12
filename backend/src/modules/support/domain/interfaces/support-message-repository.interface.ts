import { SupportMessage } from '../entities/support-message.entity';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_MESSAGE_REPOSITORY = 'SUPPORT_MESSAGE_REPOSITORY';

export interface ISupportMessageRepository {
  create(message: SupportMessage, session?: SupportTransactionSession): Promise<SupportMessage>;
  findByIdForTicket(messageId: string, ticketId: string): Promise<SupportMessage | null>;
  findByTicketId(ticketId: string, includeInternalNotes: boolean): Promise<SupportMessage[]>;
}
