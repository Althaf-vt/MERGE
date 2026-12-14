import {
  AdminReportDetailResponseDto,
  AdminReportQueueResponseDto,
  GetAdminReportsQueryDto,
  ResolveReportDto,
  ResolveReportResponseDto,
} from '../dtos/admin-report.dto';
import { CreateReportDto } from '../dtos/create-report.dto';
import { CreateReportResponseDto, ReportSummaryResponseDto } from '../dtos/report-response.dto';

export const CREATE_REPORT_USE_CASE = Symbol('CREATE_REPORT_USE_CASE');
export const GET_ADMIN_REPORTS_USE_CASE = Symbol('GET_ADMIN_REPORTS_USE_CASE');
export const GET_ADMIN_REPORT_DETAIL_USE_CASE = Symbol('GET_ADMIN_REPORT_DETAIL_USE_CASE');
export const CLAIM_REPORT_USE_CASE = Symbol('CLAIM_REPORT_USE_CASE');
export const RELEASE_REPORT_CLAIM_USE_CASE = Symbol('RELEASE_REPORT_CLAIM_USE_CASE');
export const TAKEOVER_REPORT_CLAIM_USE_CASE = Symbol('TAKEOVER_REPORT_CLAIM_USE_CASE');
export const RESOLVE_REPORT_USE_CASE = Symbol('RESOLVE_REPORT_USE_CASE');

export interface CreateReportCommand {
  readonly reporterId: string;
  readonly dto: CreateReportDto;
  readonly evidenceBuffers?: readonly Buffer[];
}

export interface AdminClaimCommand {
  readonly reportId: string;
  readonly adminId: string;
  readonly isSuperAdmin: boolean;
}

export interface ResolveReportCommand {
  readonly reportId: string;
  readonly adminId: string;
  readonly dto: ResolveReportDto;
}

export interface ICreateReportUseCase {
  execute(command: CreateReportCommand): Promise<CreateReportResponseDto>;
}

export interface IGetAdminReportsUseCase {
  execute(query: GetAdminReportsQueryDto): Promise<AdminReportQueueResponseDto>;
}

export interface IGetAdminReportDetailUseCase {
  execute(reportId: string): Promise<AdminReportDetailResponseDto>;
}

export interface IClaimReportUseCase {
  execute(command: AdminClaimCommand): Promise<ReportSummaryResponseDto>;
}

export interface IReleaseReportClaimUseCase {
  execute(command: AdminClaimCommand): Promise<ReportSummaryResponseDto>;
}

export interface ITakeoverReportClaimUseCase {
  execute(command: AdminClaimCommand): Promise<ReportSummaryResponseDto>;
}

export interface IResolveReportUseCase {
  execute(command: ResolveReportCommand): Promise<ResolveReportResponseDto>;
}
