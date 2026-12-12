import {
  PaginatedSupportTicketResponseDto,
  SupportAttachmentPresignedUrlResponseDto,
  UserSupportTicketDetailResponseDto,
} from '../dtos/support-ticket-response.dto';
import { SupportTicketPageQuery } from '../../domain/interfaces/support-ticket.types';

export const GET_USER_SUPPORT_TICKETS_USE_CASE = 'GET_USER_SUPPORT_TICKETS_USE_CASE';
export const GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE = 'GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE';
export const PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE = 'PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE';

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
