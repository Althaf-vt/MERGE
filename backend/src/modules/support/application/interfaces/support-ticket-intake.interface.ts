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

export interface SubmitSupportTicketRequest {
  readonly userId: string | null;
  readonly requesterEmail: string;
  readonly submissionChannel: SubmissionChannel;
  readonly idempotencyKey: string;
  readonly content: SupportTicketIntakeContent;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface ISupportTicketIntakeConfig {
  readonly supportPortalUrl: string;
}

export interface ISubmitSupportTicketCoreService {
  submit(request: SubmitSupportTicketRequest): Promise<SupportTicket>;
}
