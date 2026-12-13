import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';
import { SupportTopic, TicketPriority } from '../../domain/enums/support.enums';
import { SupportMessageVisibility } from '../../domain/enums/support.enums';
import { SupportMessageResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportTicketAttachmentInput } from './support-ticket-intake.interface';

export const TRIAGE_SUPPORT_TICKET_USE_CASE = 'TRIAGE_SUPPORT_TICKET_USE_CASE';
export const REPLY_ADMIN_SUPPORT_TICKET_USE_CASE = 'REPLY_ADMIN_SUPPORT_TICKET_USE_CASE';
export const SUPPORT_ADMIN_REPLY_CONFIG = 'SUPPORT_ADMIN_REPLY_CONFIG';

export interface SupportAdminReplyConfig {
  readonly supportPortalUrl: string;
  readonly supportAppealUrl: string;
}

export interface TriageSupportTicketCommand {
  readonly ticketId: string;
  readonly adminId: string;
  readonly topic: SupportTopic;
  readonly priority: TicketPriority;
}

export interface ReplyAdminSupportTicketCommand {
  readonly ticketId: string;
  readonly adminId: string;
  readonly body: string;
  readonly visibility: SupportMessageVisibility;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface ITriageSupportTicketUseCase {
  execute(command: TriageSupportTicketCommand): Promise<ClassifyTicketResult>;
}

export interface IReplyAdminSupportTicketUseCase {
  execute(command: ReplyAdminSupportTicketCommand): Promise<SupportMessageResponseDto>;
}
