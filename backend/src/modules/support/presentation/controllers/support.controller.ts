import {
  Body,
  Controller,
  Get,
  Headers,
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
} from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { UserSessionGuard } from '../../../../shared/infrastructure/security/guards/user-session.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { UploadFiles } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  SupportAttachmentPresignedUrlResponseDto,
  PaginatedSupportTicketResponseDto,
  SupportMessageResponseDto,
  SupportTicketDetailResponseDto,
  UserSupportTicketDetailResponseDto,
} from '../../application/dtos/support-ticket-response.dto';
import { CreateSupportTicketDto } from '../../application/dtos/create-support-ticket.dto';
import { ReplySupportTicketDto } from '../../application/dtos/support-ticket-action.dto';
import { SupportTicketQueryDto } from '../../application/dtos/support-ticket-query.dto';
import {
  CREATE_USER_SUPPORT_TICKET_USE_CASE,
  ICreateUserSupportTicketUseCase,
} from '../../application/interfaces/create-user-support-ticket.use-case.interface';
import {
  GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE,
  GET_USER_SUPPORT_TICKETS_USE_CASE,
  IGetUserSupportTicketDetailUseCase,
  IGetUserSupportTicketsUseCase,
  IPresignUserSupportAttachmentUseCase,
  IReopenUserSupportTicketUseCase,
  IReplyUserSupportTicketUseCase,
  PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE,
  REOPEN_USER_SUPPORT_TICKET_USE_CASE,
  REPLY_USER_SUPPORT_TICKET_USE_CASE,
} from '../../application/interfaces/user-support-ticket.use-cases.interface';
import { SupportTicketLifecycleResult } from '../../application/dtos/support-ticket-lifecycle-result.dto';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportUploadedFilesAdapter } from '../adapters/support-uploaded-files.adapter';

@Controller(API_ENDPOINTS.SUPPORT.BASE)
@UseGuards(JwtAuthGuard, UserSessionGuard)
export class SupportController {
  constructor(
    @Inject(CREATE_USER_SUPPORT_TICKET_USE_CASE)
    private readonly _createTicket: ICreateUserSupportTicketUseCase,
    @Inject(GET_USER_SUPPORT_TICKETS_USE_CASE)
    private readonly _getTickets: IGetUserSupportTicketsUseCase,
    @Inject(GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE)
    private readonly _getTicketDetail: IGetUserSupportTicketDetailUseCase,
    @Inject(REPLY_USER_SUPPORT_TICKET_USE_CASE)
    private readonly _replyToTicket: IReplyUserSupportTicketUseCase,
    @Inject(REOPEN_USER_SUPPORT_TICKET_USE_CASE)
    private readonly _reopenTicket: IReopenUserSupportTicketUseCase,
    @Inject(PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE)
    private readonly _presignAttachment: IPresignUserSupportAttachmentUseCase,
  ) {}

  @Post(API_ENDPOINTS.SUPPORT.TICKETS)
  @HttpCode(HttpStatus.CREATED)
  @UploadFiles('attachments', SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE, SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES)
  async createTicket(
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateSupportTicketDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<ApiResponse<SupportTicketDetailResponseDto>> {
    const normalizedIdempotencyKey = idempotencyKey?.trim();
    if (!normalizedIdempotencyKey) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.IDEMPOTENCY_KEY_REQUIRED);
    }

    const result = await this._createTicket.execute({
      userId: req.user.userId,
      idempotencyKey: normalizedIdempotencyKey,
      content: dto,
      attachments: SupportUploadedFilesAdapter.toAttachmentInputs(files),
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_CREATED, result);
  }

  @Get(API_ENDPOINTS.SUPPORT.TICKETS)
  @HttpCode(HttpStatus.OK)
  async getTickets(
    @Req() req: AuthenticatedRequest,
    @Query() query: SupportTicketQueryDto,
  ): Promise<ApiResponse<PaginatedSupportTicketResponseDto>> {
    const result = await this._getTickets.execute(req.user.userId, query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKETS_FETCHED, result);
  }

  @Get(API_ENDPOINTS.SUPPORT.TICKET_BY_ID)
  @HttpCode(HttpStatus.OK)
  async getTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
  ): Promise<ApiResponse<UserSupportTicketDetailResponseDto>> {
    const result = await this._getTicketDetail.execute(req.user.userId, ticketId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_FETCHED, result);
  }

  @Post(API_ENDPOINTS.SUPPORT.TICKET_MESSAGES)
  @HttpCode(HttpStatus.CREATED)
  @UploadFiles('attachments', SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE, SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES)
  async replyToTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Body() dto: ReplySupportTicketDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<ApiResponse<SupportMessageResponseDto>> {
    const result = await this._replyToTicket.execute({
      userId: req.user.userId,
      ticketId,
      body: dto.body,
      attachments: SupportUploadedFilesAdapter.toAttachmentInputs(files),
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.MESSAGE_POSTED, result);
  }

  @Post(API_ENDPOINTS.SUPPORT.TICKET_REOPEN)
  @HttpCode(HttpStatus.OK)
  async reopenTicket(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
  ): Promise<ApiResponse<SupportTicketLifecycleResult>> {
    const result = await this._reopenTicket.execute(req.user.userId, ticketId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_REOPENED, result);
  }

  @Get(API_ENDPOINTS.SUPPORT.ATTACHMENT_PRESIGN)
  @HttpCode(HttpStatus.OK)
  async presignAttachment(
    @Req() req: AuthenticatedRequest,
    @Param('id') ticketId: string,
    @Param('messageId') messageId: string,
    @Param('attachmentIndex', ParseIntPipe) attachmentIndex: number,
  ): Promise<ApiResponse<SupportAttachmentPresignedUrlResponseDto>> {
    const result = await this._presignAttachment.execute(req.user.userId, ticketId, messageId, attachmentIndex);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.ATTACHMENT_PRESIGNED, result);
  }
}
