import {
  AppealSupportTicketCreatedResponseDto,
  AppealSupportTicketDetailResponseDto,
  SupportAttachmentPresignedUrlResponseDto,
  SupportMessageResponseDto,
} from '../dtos/support-ticket-response.dto';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { SupportTicketAttachmentInput, SupportTicketIntakeContent } from './support-ticket-intake.interface';

export const CREATE_APPEAL_SUPPORT_TICKET_USE_CASE = 'CREATE_APPEAL_SUPPORT_TICKET_USE_CASE';
export const GET_APPEAL_SUPPORT_TICKET_DETAIL_USE_CASE = 'GET_APPEAL_SUPPORT_TICKET_DETAIL_USE_CASE';
export const REPLY_APPEAL_SUPPORT_TICKET_USE_CASE = 'REPLY_APPEAL_SUPPORT_TICKET_USE_CASE';
export const REOPEN_APPEAL_SUPPORT_TICKET_USE_CASE = 'REOPEN_APPEAL_SUPPORT_TICKET_USE_CASE';
export const PRESIGN_APPEAL_SUPPORT_ATTACHMENT_USE_CASE = 'PRESIGN_APPEAL_SUPPORT_ATTACHMENT_USE_CASE';
export const SUPPORT_APPEAL_TICKET_CONFIG = 'SUPPORT_APPEAL_TICKET_CONFIG';

export interface SupportAppealTicketConfig {
  readonly rateLimitMaxRequests: number;
  readonly rateLimitWindowSeconds: number;
}

export interface CreateAppealSupportTicketCommand {
  readonly idempotencyKey: string;
  readonly content: SupportTicketIntakeContent;
  readonly email?: string;
  readonly otp?: string;
  readonly appealToken?: string;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface ReplyAppealSupportTicketCommand {
  readonly ticketCode: string;
  readonly trackingToken: string;
  readonly body: string;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface ICreateAppealSupportTicketUseCase {
  execute(command: CreateAppealSupportTicketCommand): Promise<AppealSupportTicketCreatedResponseDto>;
}

export interface IGetAppealSupportTicketDetailUseCase {
  execute(ticketCode: string, trackingToken: string): Promise<AppealSupportTicketDetailResponseDto>;
}

export interface IReplyAppealSupportTicketUseCase {
  execute(command: ReplyAppealSupportTicketCommand): Promise<SupportMessageResponseDto>;
}

export interface IReopenAppealSupportTicketUseCase {
  execute(ticketCode: string, trackingToken: string): Promise<SupportTicketLifecycleResult>;
}

export interface IPresignAppealSupportAttachmentUseCase {
  execute(
    ticketCode: string,
    trackingToken: string,
    messageId: string,
    attachmentIndex: number,
  ): Promise<SupportAttachmentPresignedUrlResponseDto>;
}
