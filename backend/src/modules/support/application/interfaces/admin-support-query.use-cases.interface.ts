import { AdminSupportTicketQueryDto } from '../dtos/support-ticket-query.dto';
import {
  AdminSupportTicketThreadDetailResponseDto,
  PaginatedAdminSupportQueueResponseDto,
  SupportAgentWorkloadSummaryResponseDto,
  SupportOperationalMetricsResponseDto,
} from '../dtos/support-ticket-response.dto';

export const GET_ADMIN_SUPPORT_QUEUE_USE_CASE = 'GET_ADMIN_SUPPORT_QUEUE_USE_CASE';
export const GET_ADMIN_SUPPORT_TICKET_DETAIL_USE_CASE = 'GET_ADMIN_SUPPORT_TICKET_DETAIL_USE_CASE';
export const GET_ADMIN_SUPPORT_WORKLOAD_USE_CASE = 'GET_ADMIN_SUPPORT_WORKLOAD_USE_CASE';
export const GET_ADMIN_SUPPORT_METRICS_USE_CASE = 'GET_ADMIN_SUPPORT_METRICS_USE_CASE';

export interface AdminSupportOperationalMetricsQuery {
  readonly from: Date;
  readonly to: Date;
}

export interface IGetAdminSupportQueueUseCase {
  execute(adminId: string, query: AdminSupportTicketQueryDto): Promise<PaginatedAdminSupportQueueResponseDto>;
}

export interface IGetAdminSupportTicketDetailUseCase {
  execute(adminId: string, ticketId: string): Promise<AdminSupportTicketThreadDetailResponseDto>;
}

export interface IGetAdminSupportWorkloadUseCase {
  execute(adminId: string): Promise<SupportAgentWorkloadSummaryResponseDto[]>;
}

export interface IGetAdminSupportMetricsUseCase {
  execute(adminId: string, query: AdminSupportOperationalMetricsQuery): Promise<SupportOperationalMetricsResponseDto>;
}
