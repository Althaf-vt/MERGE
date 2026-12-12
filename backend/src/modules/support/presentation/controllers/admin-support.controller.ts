import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { UploadFiles } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  GET_ADMIN_SUPPORT_METRICS_USE_CASE,
  GET_ADMIN_SUPPORT_QUEUE_USE_CASE,
  GET_ADMIN_SUPPORT_TICKET_DETAIL_USE_CASE,
  GET_ADMIN_SUPPORT_WORKLOAD_USE_CASE,
  IGetAdminSupportMetricsUseCase,
  IGetAdminSupportQueueUseCase,
  IGetAdminSupportTicketDetailUseCase,
  IGetAdminSupportWorkloadUseCase,
} from '../../application/interfaces/admin-support-query.use-cases.interface';
import {
  IReplyAdminSupportTicketUseCase,
  ITriageSupportTicketUseCase,
  REPLY_ADMIN_SUPPORT_TICKET_USE_CASE,
  TRIAGE_SUPPORT_TICKET_USE_CASE,
} from '../../application/interfaces/admin-support-mutation.use-cases.interface';
import {
  IMarkWaitingInternalSupportTicketUseCase,
  IReleaseAdminSupportTicketUseCase,
  IRequestInfoAdminSupportTicketUseCase,
  IResolveAdminSupportTicketUseCase,
  MARK_WAITING_INTERNAL_SUPPORT_TICKET_USE_CASE,
  RELEASE_ADMIN_SUPPORT_TICKET_USE_CASE,
  REQUEST_INFO_ADMIN_SUPPORT_TICKET_USE_CASE,
  RESOLVE_ADMIN_SUPPORT_TICKET_USE_CASE,
} from '../../application/interfaces/admin-support-ticket-lifecycle.use-cases.interface';
import {
  IPresignAdminSupportAttachmentUseCase,
  PRESIGN_ADMIN_SUPPORT_ATTACHMENT_USE_CASE,
} from '../../application/interfaces/admin-support-attachment.use-cases.interface';
import {
  ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE,
  IAssignSupportTicketManuallyUseCase,
  ManualSupportTicketAssignmentResult,
} from '../../application/interfaces/assign-support-ticket-manually.use-case.interface';
import {
  IReplaySupportAssignmentAuditUseCase,
  REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE,
} from '../../application/interfaces/replay-support-assignment-audit.use-case.interface';
import { AdminSupportOperationalMetricsQueryDto } from '../../application/dtos/support-ticket-query.dto';
import {
  AdminReplySupportTicketDto,
  AssignSupportTicketDto,
  ConfirmSupportTicketTriageDto,
  ResolveSupportTicketDto,
} from '../../application/dtos/support-ticket-action.dto';
import { AdminSupportTicketQueryDto } from '../../application/dtos/support-ticket-query.dto';
import {
  AdminSupportTicketThreadDetailResponseDto,
  PaginatedAdminSupportQueueResponseDto,
  SupportAgentWorkloadSummaryResponseDto,
  SupportAttachmentPresignedUrlResponseDto,
  SupportMessageResponseDto,
  SupportOperationalMetricsResponseDto,
} from '../../application/dtos/support-ticket-response.dto';
import { SupportTicketLifecycleResult } from '../../application/dtos/support-ticket-lifecycle-result.dto';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';
import { SupportUploadedFilesAdapter } from '../adapters/support-uploaded-files.adapter';
import { AdminSessionGuard } from '../../../admin/infrastructure/security/guards/admin-session.guard';
import { AdminAuditAction, AdminAuditResourceType } from '../../../admin/domain/enums/admin-audit.enums';
import { AuditLog } from '../../../admin/presentation/decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../../admin/presentation/interceptors/admin-audit.interceptor';

const getRouteParam = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' ? value : undefined;

@Controller(API_ENDPOINTS.ADMIN.SUPPORT.BASE)
@UseGuards(JwtAuthGuard, AdminSessionGuard, AdminPermissionsGuard)
@UseInterceptors(AdminAuditInterceptor)
export class AdminSupportController {
  constructor(
    @Inject(GET_ADMIN_SUPPORT_QUEUE_USE_CASE)
    private readonly _getQueue: IGetAdminSupportQueueUseCase,
    @Inject(GET_ADMIN_SUPPORT_TICKET_DETAIL_USE_CASE)
    private readonly _getTicketDetail: IGetAdminSupportTicketDetailUseCase,
    @Inject(GET_ADMIN_SUPPORT_WORKLOAD_USE_CASE)
    private readonly _getWorkload: IGetAdminSupportWorkloadUseCase,
    @Inject(GET_ADMIN_SUPPORT_METRICS_USE_CASE)
    private readonly _getMetrics: IGetAdminSupportMetricsUseCase,
    @Inject(TRIAGE_SUPPORT_TICKET_USE_CASE)
    private readonly _triageTicket: ITriageSupportTicketUseCase,
    @Inject(REPLY_ADMIN_SUPPORT_TICKET_USE_CASE)
    private readonly _replyToTicket: IReplyAdminSupportTicketUseCase,
    @Inject(REQUEST_INFO_ADMIN_SUPPORT_TICKET_USE_CASE)
    private readonly _requestInfo: IRequestInfoAdminSupportTicketUseCase,
    @Inject(MARK_WAITING_INTERNAL_SUPPORT_TICKET_USE_CASE)
    private readonly _markWaitingInternal: IMarkWaitingInternalSupportTicketUseCase,
    @Inject(RESOLVE_ADMIN_SUPPORT_TICKET_USE_CASE)
    private readonly _resolveTicket: IResolveAdminSupportTicketUseCase,
    @Inject(ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE)
    private readonly _assignTicket: IAssignSupportTicketManuallyUseCase,
    @Inject(RELEASE_ADMIN_SUPPORT_TICKET_USE_CASE)
    private readonly _releaseTicket: IReleaseAdminSupportTicketUseCase,
    @Inject(PRESIGN_ADMIN_SUPPORT_ATTACHMENT_USE_CASE)
    private readonly _presignAttachment: IPresignAdminSupportAttachmentUseCase,
    @Inject(REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE)
    private readonly _replayAssignmentAudit: IReplaySupportAssignmentAuditUseCase,
  ) {}

  @Get(API_ENDPOINTS.ADMIN.SUPPORT.TICKETS)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_VIEW)
  async getQueue(
    @Req() req: AuthenticatedRequest,
    @Query() query: AdminSupportTicketQueryDto,
  ): Promise<ApiResponse<PaginatedAdminSupportQueueResponseDto>> {
    const result = await this._getQueue.execute(req.user.userId, query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.QUEUE_FETCHED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.SUPPORT.WORKLOAD)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_ASSIGN)
  async getWorkload(@Req() req: AuthenticatedRequest): Promise<ApiResponse<SupportAgentWorkloadSummaryResponseDto[]>> {
    const result = await this._getWorkload.execute(req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.WORKLOAD_FETCHED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.SUPPORT.METRICS)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(
    AdminPermission.SUPPORT_VIEW,
    AdminPermission.SUPPORT_ASSIGN,
    AdminPermission.SUPPORT_SAFETY_REVIEW,
  )
  async getMetrics(
    @Req() req: AuthenticatedRequest,
    @Query() query: AdminSupportOperationalMetricsQueryDto,
  ): Promise<ApiResponse<SupportOperationalMetricsResponseDto>> {
    const result = await this._getMetrics.execute(req.user.userId, query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.METRICS_FETCHED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_BY_ID)
  @HttpCode(HttpStatus.OK)
  async getTicketDetail(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
  ): Promise<ApiResponse<AdminSupportTicketThreadDetailResponseDto>> {
    const result = await this._getTicketDetail.execute(req.user.userId, ticketId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_FETCHED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_TRIAGE)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_TRIAGE)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_TRIAGED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
  })
  async confirmTriage(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Body() dto: ConfirmSupportTicketTriageDto,
  ): Promise<ApiResponse<ClassifyTicketResult>> {
    const result = await this._triageTicket.execute({
      ticketId,
      adminId: req.user.userId,
      topic: dto.topic,
      priority: dto.priority,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.TICKET_TRIAGED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_MESSAGES)
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions(AdminPermission.SUPPORT_MANAGE)
  @UploadFiles('attachments', SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE, SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
  })
  async replyToTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Body() dto: AdminReplySupportTicketDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<ApiResponse<SupportMessageResponseDto>> {
    const result = await this._replyToTicket.execute({
      ticketId,
      adminId: req.user.userId,
      body: dto.body,
      visibility: dto.visibility,
      attachments: SupportUploadedFilesAdapter.toAttachmentInputs(files),
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.MESSAGE_POSTED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_REQUEST_INFO)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_MANAGE)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
  })
  async requestInfo(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
  ): Promise<ApiResponse<SupportTicketLifecycleResult>> {
    const result = await this._requestInfo.execute({ ticketId, adminId: req.user.userId });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.INFO_REQUESTED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_WAITING_INTERNAL)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_MANAGE)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
  })
  async markWaitingInternal(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
  ): Promise<ApiResponse<SupportTicketLifecycleResult>> {
    const result = await this._markWaitingInternal.execute({ ticketId, adminId: req.user.userId });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.WAITING_INTERNAL, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_RESOLVE)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_MANAGE)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_RESOLVED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
  })
  async resolveTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Body() dto: ResolveSupportTicketDto,
  ): Promise<ApiResponse<SupportTicketLifecycleResult>> {
    const result = await this._resolveTicket.execute({
      ticketId,
      adminId: req.user.userId,
      resolutionSummary: dto.resolutionSummary,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.TICKET_RESOLVED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_ASSIGN)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_ASSIGN)
  @AuditLog<ManualSupportTicketAssignmentResult>({
    action: (_req, response) =>
      response.data?.assignment.capacityOverridden
        ? AdminAuditAction.SUPPORT_CAPACITY_OVERRIDDEN
        : AdminAuditAction.SUPPORT_TICKET_ASSIGNED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
    extractDetails: (_req, response) =>
      response.data
        ? {
            assigneeId: response.data.assignment.assignedTo,
            capacityOverridden: response.data.assignment.capacityOverridden,
          }
        : undefined,
  })
  async assignTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Body() dto: AssignSupportTicketDto,
  ): Promise<ApiResponse<ManualSupportTicketAssignmentResult>> {
    const result = await this._assignTicket.execute({
      ticketId,
      actorId: req.user.userId,
      assigneeId: dto.assigneeId,
      force: dto.capacityOverridden,
      reason: dto.reason,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.TICKET_ASSIGNED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.TICKET_RELEASE)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_ASSIGN)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_RELEASED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (req) => getRouteParam(req.params.id),
  })
  async releaseTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
  ): Promise<ApiResponse<SupportTicketLifecycleResult>> {
    const result = await this._releaseTicket.execute({ ticketId, adminId: req.user.userId });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.TICKET_RELEASED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.SUPPORT.ATTACHMENT_PRESIGN)
  @HttpCode(HttpStatus.OK)
  async presignAttachment(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Param('messageId') messageId: string,
    @Param('attachmentIndex', ParseIntPipe) attachmentIndex: number,
  ): Promise<ApiResponse<SupportAttachmentPresignedUrlResponseDto>> {
    const result = await this._presignAttachment.execute({
      ticketId,
      messageId,
      attachmentIndex,
      adminId: req.user.userId,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.ATTACHMENT_PRESIGNED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.SUPPORT.REPLAY_ASSIGNMENT_AUDIT)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SUPPORT_OVERRIDE)
  @AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET_ACTIVITY,
    extractResourceId: (req) => getRouteParam(req.params.activityId),
  })
  async replayAssignmentAudit(@Param('activityId') activityId: string): Promise<ApiResponse<void>> {
    await this._replayAssignmentAudit.execute(activityId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SUPPORT.AUDIT_REPLAYED);
  }
}
