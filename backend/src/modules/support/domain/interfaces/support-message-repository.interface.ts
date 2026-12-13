import { SupportMessage } from '../entities/support-message.entity';
import { AttachmentScanStatus } from '../enums/support.enums';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_MESSAGE_REPOSITORY = 'SUPPORT_MESSAGE_REPOSITORY';

export interface PendingAttachmentScanRecord {
  readonly messageId: string;
  readonly ticketId: string;
  readonly createdAt: Date;
}

export interface ISupportMessageRepository {
  create(message: SupportMessage, session?: SupportTransactionSession): Promise<SupportMessage>;
  findByIdForTicket(messageId: string, ticketId: string): Promise<SupportMessage | null>;
  findByTicketId(ticketId: string, includeInternalNotes: boolean): Promise<SupportMessage[]>;
  updateAttachmentScanStatus(messageId: string, s3Key: string, scanStatus: AttachmentScanStatus): Promise<boolean>;
  findPendingAttachmentScans(cutoffDate: Date, limit: number): Promise<PendingAttachmentScanRecord[]>;
}
