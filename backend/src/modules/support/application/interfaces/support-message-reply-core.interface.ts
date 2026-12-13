import { SupportMessageResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportMessageVisibility, SupportSenderType } from '../../domain/enums/support.enums';
import { SupportTicketAttachmentInput } from './support-ticket-intake.interface';

export const SUPPORT_MESSAGE_REPLY_CORE_SERVICE = 'SUPPORT_MESSAGE_REPLY_CORE_SERVICE';

export interface SupportMessageReplyRequest {
  readonly ticketId: string;
  readonly senderType: SupportSenderType;
  readonly senderId: string | null;
  readonly senderDisplayAlias?: string;
  readonly visibility: SupportMessageVisibility;
  readonly body: string;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface ISupportMessageReplyCoreService {
  reply(request: SupportMessageReplyRequest): Promise<SupportMessageResponseDto>;
}
