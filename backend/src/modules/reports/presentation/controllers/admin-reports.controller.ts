import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  AdminReportDetailResponseDto,
  AdminReportQueueResponseDto,
  GetAdminReportsQueryDto,
  ResolveReportDto,
  ResolveReportResponseDto,
} from '../../application/dtos/admin-report.dto';
import { ReportSummaryResponseDto } from '../../application/dtos/report-response.dto';
import {
  CLAIM_REPORT_USE_CASE,
  GET_ADMIN_REPORT_DETAIL_USE_CASE,
  GET_ADMIN_REPORTS_USE_CASE,
  IClaimReportUseCase,
  IGetAdminReportDetailUseCase,
  IGetAdminReportsUseCase,
  IReleaseReportClaimUseCase,
  IResolveReportUseCase,
  ITakeoverReportClaimUseCase,
  RELEASE_REPORT_CLAIM_USE_CASE,
  RESOLVE_REPORT_USE_CASE,
  TAKEOVER_REPORT_CLAIM_USE_CASE,
} from '../../application/interfaces/report-use-cases.interface';
import { ReportResolutionDecision } from '../../domain/enums/report.enums';
import {
  AuditReportClaim,
  AuditReportRelease,
  AuditReportResolution,
  AuditReportTakeover,
  UseAdminReportAudit,
} from '../../../admin/presentation/contracts/admin-report-http.contract';

@Controller(API_ENDPOINTS.ADMIN.REPORTS.BASE)
@UseGuards(JwtAuthGuard, AdminPermissionsGuard)
@UseAdminReportAudit()
export class AdminReportsController {
  constructor(
    @Inject(GET_ADMIN_REPORTS_USE_CASE)
    private readonly getAdminReportsUseCase: IGetAdminReportsUseCase,
    @Inject(GET_ADMIN_REPORT_DETAIL_USE_CASE)
    private readonly getAdminReportDetailUseCase: IGetAdminReportDetailUseCase,
    @Inject(CLAIM_REPORT_USE_CASE)
    private readonly claimReportUseCase: IClaimReportUseCase,
    @Inject(RELEASE_REPORT_CLAIM_USE_CASE)
    private readonly releaseReportClaimUseCase: IReleaseReportClaimUseCase,
    @Inject(TAKEOVER_REPORT_CLAIM_USE_CASE)
    private readonly takeoverReportClaimUseCase: ITakeoverReportClaimUseCase,
    @Inject(RESOLVE_REPORT_USE_CASE)
    private readonly resolveReportUseCase: IResolveReportUseCase,
  ) {}

  @Get()
  @RequirePermissions(AdminPermission.REPORTS_VIEW)
  public async getQueue(@Query() query: GetAdminReportsQueryDto): Promise<ApiResponse<AdminReportQueueResponseDto>> {
    const result = await this.getAdminReportsUseCase.execute(query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.REPORTS.QUEUE_FETCHED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.REPORTS.BY_ID)
  @RequirePermissions(AdminPermission.REPORTS_VIEW)
  public async getDetail(@Param('id') reportId: string): Promise<ApiResponse<AdminReportDetailResponseDto>> {
    const result = await this.getAdminReportDetailUseCase.execute(reportId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.REPORTS.DETAILS_FETCHED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.REPORTS.CLAIM)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.REPORTS_MANAGE)
  @AuditReportClaim()
  public async claimReport(
    @Param('id') reportId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<ReportSummaryResponseDto>> {
    const result = await this.claimReportUseCase.execute({
      reportId,
      adminId: req.user.userId,
      isSuperAdmin: req.user.role === AdminRole.SUPER_ADMIN,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.REPORTS.CLAIMED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.REPORTS.RELEASE)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.REPORTS_MANAGE)
  @AuditReportRelease()
  public async releaseClaim(
    @Param('id') reportId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<ReportSummaryResponseDto>> {
    const result = await this.releaseReportClaimUseCase.execute({
      reportId,
      adminId: req.user.userId,
      isSuperAdmin: req.user.role === AdminRole.SUPER_ADMIN,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.REPORTS.RELEASED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.REPORTS.TAKEOVER)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.REPORTS_MANAGE)
  @AuditReportTakeover()
  public async takeoverClaim(
    @Param('id') reportId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<ReportSummaryResponseDto>> {
    const result = await this.takeoverReportClaimUseCase.execute({
      reportId,
      adminId: req.user.userId,
      isSuperAdmin: req.user.role === AdminRole.SUPER_ADMIN,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.REPORTS.TAKEN_OVER, result);
  }

  @Post(API_ENDPOINTS.ADMIN.REPORTS.RESOLVE)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.REPORTS_MANAGE)
  @AuditReportResolution()
  public async resolveReport(
    @Param('id') reportId: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: ResolveReportDto,
  ): Promise<ApiResponse<ResolveReportResponseDto>> {
    const result = await this.resolveReportUseCase.execute({
      reportId,
      adminId: req.user.userId,
      dto,
    });

    const message =
      dto.decision === ReportResolutionDecision.DISMISS_NO_VIOLATION
        ? RESPONSE_MESSAGES.ADMIN.REPORTS.DISMISSED_NO_VIOLATION
        : dto.decision === ReportResolutionDecision.DISMISS_FALSE_OR_ABUSIVE
          ? RESPONSE_MESSAGES.ADMIN.REPORTS.DISMISSED_FALSE_OR_ABUSIVE
          : RESPONSE_MESSAGES.ADMIN.REPORTS.SANCTION_APPLIED;

    return ApiResponseHelper.success(message, result);
  }
}
