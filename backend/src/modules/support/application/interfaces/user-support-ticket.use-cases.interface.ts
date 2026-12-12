import {
  PaginatedSupportTicketResponseDto,
  SupportAttachmentPresignedUrlResponseDto,
  SupportMessageResponseDto,
  UserSupportTicketDetailResponseDto,
} from '../dtos/support-ticket-response.dto';
import { SupportTicketPageQuery } from '../../domain/interfaces/support-ticket.types';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { SupportTicketAttachmentInput } from './support-ticket-intake.interface';

export const GET_USER_SUPPORT_TICKETS_USE_CASE = 'GET_USER_SUPPORT_TICKETS_USE_CASE';
export const GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE = 'GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE';
export const PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE = 'PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE';
export const REPLY_USER_SUPPORT_TICKET_USE_CASE = 'REPLY_USER_SUPPORT_TICKET_USE_CASE';
export const REOPEN_USER_SUPPORT_TICKET_USE_CASE = 'REOPEN_USER_SUPPORT_TICKET_USE_CASE';

export interface ReplyUserSupportTicketCommand {
  readonly userId: string;
  readonly ticketId: string;
  readonly body: string;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface IGetUserSupportTicketsUseCase {
  execute(userId: string, query: SupportTicketPageQuery): Promise<PaginatedSupportTicketResponseDto>;
}

export interface IGetUserSupportTicketDetailUseCase {
  execute(userId: string, ticketId: string): Promise<UserSupportTicketDetailResponseDto>;
}

export interface IPresignUserSupportAttachmentUseCase {
  execute(
    userId: string,
    ticketId: string,
    messageId: string,
    attachmentIndex: number,
  ): Promise<SupportAttachmentPresignedUrlResponseDto>;
}

export interface IReplyUserSupportTicketUseCase {
  execute(command: ReplyUserSupportTicketCommand): Promise<SupportMessageResponseDto>;
}

export interface IReopenUserSupportTicketUseCase {
  execute(userId: string, ticketId: string): Promise<SupportTicketLifecycleResult>;
}
