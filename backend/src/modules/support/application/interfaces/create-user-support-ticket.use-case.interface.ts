import { SupportTicketDetailResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportTicketAttachmentInput, SupportTicketIntakeContent } from './support-ticket-intake.interface';

export const CREATE_USER_SUPPORT_TICKET_USE_CASE = 'CREATE_USER_SUPPORT_TICKET_USE_CASE';

export interface CreateUserSupportTicketCommand {
  readonly userId: string;
  readonly idempotencyKey: string;
  readonly content: SupportTicketIntakeContent;
  readonly attachments?: readonly SupportTicketAttachmentInput[];
}

export interface ICreateUserSupportTicketUseCase {
  execute(command: CreateUserSupportTicketCommand): Promise<SupportTicketDetailResponseDto>;
}
