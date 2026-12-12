import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const REQUEST_INFO_ADMIN_SUPPORT_TICKET_USE_CASE = 'REQUEST_INFO_ADMIN_SUPPORT_TICKET_USE_CASE';
export const MARK_WAITING_INTERNAL_SUPPORT_TICKET_USE_CASE = 'MARK_WAITING_INTERNAL_SUPPORT_TICKET_USE_CASE';
export const RESOLVE_ADMIN_SUPPORT_TICKET_USE_CASE = 'RESOLVE_ADMIN_SUPPORT_TICKET_USE_CASE';
export const RELEASE_ADMIN_SUPPORT_TICKET_USE_CASE = 'RELEASE_ADMIN_SUPPORT_TICKET_USE_CASE';

export interface RequestInfoAdminSupportTicketCommand {
  readonly ticketId: string;
  readonly adminId: string;
}

export interface MarkWaitingInternalSupportTicketCommand {
  readonly ticketId: string;
  readonly adminId: string;
}

export interface ResolveAdminSupportTicketCommand {
  readonly ticketId: string;
  readonly adminId: string;
  readonly resolutionSummary: string;
}

export interface ReleaseAdminSupportTicketCommand {
  readonly ticketId: string;
  readonly adminId: string;
}

export interface IRequestInfoAdminSupportTicketUseCase {
  execute(command: RequestInfoAdminSupportTicketCommand): Promise<SupportTicketLifecycleResult>;
}

export interface IMarkWaitingInternalSupportTicketUseCase {
  execute(command: MarkWaitingInternalSupportTicketCommand): Promise<SupportTicketLifecycleResult>;
}

export interface IResolveAdminSupportTicketUseCase {
  execute(command: ResolveAdminSupportTicketCommand): Promise<SupportTicketLifecycleResult>;
}

export interface IReleaseAdminSupportTicketUseCase {
  execute(command: ReleaseAdminSupportTicketCommand): Promise<SupportTicketLifecycleResult>;
}
