import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SubmissionChannel, TicketCategory } from '../../domain/enums/support.enums';
import { SupportTicketRelatedEntityRef } from '../../domain/interfaces/support-ticket.types';

export const SUBMIT_SUPPORT_TICKET_CORE_SERVICE = 'SUBMIT_SUPPORT_TICKET_CORE_SERVICE';
export const SUPPORT_TICKET_INTAKE_CONFIG = 'SUPPORT_TICKET_INTAKE_CONFIG';

export interface SupportTicketAttachmentInput {
  readonly originalName: string;
  readonly buffer: Buffer;
}

export interface SupportTicketIntakeContent {
  readonly subject: string;
  readonly description: string;
  readonly hintCategory?: TicketCategory;
  readonly parentTicketId?: string;
  readonly relatedEntityRef?: SupportTicketRelatedEntityRef;
}

interface SupportTicketIntakeRequest {
  readonly requesterEmail: string;
  readonly idempotencyKey: string;
  readonly content: SupportTicketIntakeContent;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface SubmitPublicSupportTicketRequest extends SupportTicketIntakeRequest {
  readonly userId: null;
  readonly submissionChannel: SubmissionChannel.PUBLIC_OTP | SubmissionChannel.APPEAL_TOKEN;
}

export interface SubmitAuthenticatedSupportTicketRequest extends SupportTicketIntakeRequest {
  readonly userId: string;
  readonly submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP;
}

export type SubmitSupportTicketRequest = SubmitPublicSupportTicketRequest | SubmitAuthenticatedSupportTicketRequest;

export interface ISupportTicketIntakeConfig {
  readonly supportPortalUrl: string;
  readonly supportAppealUrl: string;
}

export interface PublicSupportTicketIntakeResult {
  readonly ticket: SupportTicket;
  readonly trackingToken: string;
}

export interface AuthenticatedSupportTicketIntakeResult {
  readonly ticket: SupportTicket;
  readonly trackingToken: null;
}

export type SupportTicketIntakeResult = PublicSupportTicketIntakeResult | AuthenticatedSupportTicketIntakeResult;

export interface ISubmitSupportTicketCoreService {
  submit(request: SubmitPublicSupportTicketRequest): Promise<PublicSupportTicketIntakeResult>;
  submit(request: SubmitAuthenticatedSupportTicketRequest): Promise<AuthenticatedSupportTicketIntakeResult>;
}
