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
  UploadedFiles,
} from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { UploadFiles } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  CreateAppealSupportTicketDto,
  RequestSupportAppealOtpDto,
  VerifySupportAppealOtpDto,
} from '../../application/dtos/create-support-ticket.dto';
import { ReplySupportTicketDto } from '../../application/dtos/support-ticket-action.dto';
import {
  AppealSupportTicketCreatedResponseDto,
  AppealSupportTicketDetailResponseDto,
  SupportAttachmentPresignedUrlResponseDto,
  SupportMessageResponseDto,
  SupportAppealOtpVerificationResponseDto,
} from '../../application/dtos/support-ticket-response.dto';
import { SupportTicketLifecycleResult } from '../../application/dtos/support-ticket-lifecycle-result.dto';
import {
  CREATE_APPEAL_SUPPORT_TICKET_USE_CASE,
  CreateAppealSupportTicketCommand,
  GET_APPEAL_SUPPORT_TICKET_DETAIL_USE_CASE,
  ICreateAppealSupportTicketUseCase,
  IGetAppealSupportTicketDetailUseCase,
  IPresignAppealSupportAttachmentUseCase,
  IReplyAppealSupportTicketUseCase,
  IReopenAppealSupportTicketUseCase,
  PRESIGN_APPEAL_SUPPORT_ATTACHMENT_USE_CASE,
  REPLY_APPEAL_SUPPORT_TICKET_USE_CASE,
  REOPEN_APPEAL_SUPPORT_TICKET_USE_CASE,
} from '../../application/interfaces/appeal-support-ticket.use-cases.interface';
import {
  IVerifyAppealOtpUseCase,
  IRequestAppealOtpUseCase,
  REQUEST_APPEAL_OTP_USE_CASE,
  VERIFY_APPEAL_OTP_USE_CASE,
} from '../../application/interfaces/appeal-otp.use-cases.interface';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportUploadedFilesAdapter } from '../adapters/support-uploaded-files.adapter';

@Controller(API_ENDPOINTS.SUPPORT_APPEALS.BASE)
export class SupportAppealController {
  constructor(
    @Inject(REQUEST_APPEAL_OTP_USE_CASE)
    private readonly _requestOtp: IRequestAppealOtpUseCase,
    @Inject(VERIFY_APPEAL_OTP_USE_CASE)
    private readonly _verifyOtp: IVerifyAppealOtpUseCase,
    @Inject(CREATE_APPEAL_SUPPORT_TICKET_USE_CASE)
    private readonly _createTicket: ICreateAppealSupportTicketUseCase,
    @Inject(GET_APPEAL_SUPPORT_TICKET_DETAIL_USE_CASE)
    private readonly _getTicketDetail: IGetAppealSupportTicketDetailUseCase,
    @Inject(REPLY_APPEAL_SUPPORT_TICKET_USE_CASE)
    private readonly _replyToTicket: IReplyAppealSupportTicketUseCase,
    @Inject(REOPEN_APPEAL_SUPPORT_TICKET_USE_CASE)
    private readonly _reopenTicket: IReopenAppealSupportTicketUseCase,
    @Inject(PRESIGN_APPEAL_SUPPORT_ATTACHMENT_USE_CASE)
    private readonly _presignAttachment: IPresignAppealSupportAttachmentUseCase,
  ) {}

  @Post(API_ENDPOINTS.SUPPORT_APPEALS.OTP_REQUEST)
  @HttpCode(HttpStatus.OK)
  async requestOtp(@Body() dto: RequestSupportAppealOtpDto): Promise<ApiResponse> {
    await this._requestOtp.execute({ email: dto.email });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.APPEAL_OTP_SENT);
  }

  @Post(API_ENDPOINTS.SUPPORT_APPEALS.OTP_VERIFY)
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() dto: VerifySupportAppealOtpDto,
  ): Promise<ApiResponse<SupportAppealOtpVerificationResponseDto>> {
    const result = await this._verifyOtp.execute({ email: dto.email, otp: dto.otp, ticketCode: dto.ticketCode });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.APPEAL_OTP_VERIFIED, result);
  }

  @Post(API_ENDPOINTS.SUPPORT_APPEALS.TICKETS)
  @HttpCode(HttpStatus.CREATED)
  @UploadFiles('attachments', SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE, SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES)
  async createTicket(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateAppealSupportTicketDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<ApiResponse<AppealSupportTicketCreatedResponseDto>> {
    const normalizedIdempotencyKey = idempotencyKey?.trim();
    if (!normalizedIdempotencyKey) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.IDEMPOTENCY_KEY_REQUIRED);
    }

    const command: CreateAppealSupportTicketCommand = {
      idempotencyKey: normalizedIdempotencyKey,
      content: dto,
      email: dto.email,
      otp: dto.otp,
      appealToken: dto.appealToken,
      attachments: SupportUploadedFilesAdapter.toAttachmentInputs(files),
    };
    const result = await this._createTicket.execute(command);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_CREATED, result);
  }

  @Get(API_ENDPOINTS.SUPPORT_APPEALS.TICKET_BY_CODE)
  @HttpCode(HttpStatus.OK)
  async getTicket(
    @Param('ticketCode') ticketCode: string,
    @Headers('x-appeal-token') trackingToken: string | undefined,
  ): Promise<ApiResponse<AppealSupportTicketDetailResponseDto>> {
    const result = await this._getTicketDetail.execute(ticketCode, this._requireTrackingToken(trackingToken));
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_FETCHED, result);
  }

  @Post(API_ENDPOINTS.SUPPORT_APPEALS.TICKET_MESSAGES)
  @HttpCode(HttpStatus.CREATED)
  @UploadFiles('attachments', SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE, SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES)
  async replyToTicket(
    @Param('ticketCode') ticketCode: string,
    @Headers('x-appeal-token') trackingToken: string | undefined,
    @Body() dto: ReplySupportTicketDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<ApiResponse<SupportMessageResponseDto>> {
    const result = await this._replyToTicket.execute({
      ticketCode,
      trackingToken: this._requireTrackingToken(trackingToken),
      body: dto.body,
      attachments: SupportUploadedFilesAdapter.toAttachmentInputs(files),
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.MESSAGE_POSTED, result);
  }

  @Post(API_ENDPOINTS.SUPPORT_APPEALS.TICKET_REOPEN)
  @HttpCode(HttpStatus.OK)
  async reopenTicket(
    @Param('ticketCode') ticketCode: string,
    @Headers('x-appeal-token') trackingToken: string | undefined,
  ): Promise<ApiResponse<SupportTicketLifecycleResult>> {
    const result = await this._reopenTicket.execute(ticketCode, this._requireTrackingToken(trackingToken));
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.TICKET_REOPENED, result);
  }

  @Get(API_ENDPOINTS.SUPPORT_APPEALS.ATTACHMENT_PRESIGN)
  @HttpCode(HttpStatus.OK)
  async presignAttachment(
    @Param('ticketCode') ticketCode: string,
    @Headers('x-appeal-token') trackingToken: string | undefined,
    @Param('messageId') messageId: string,
    @Param('attachmentIndex', ParseIntPipe) attachmentIndex: number,
  ): Promise<ApiResponse<SupportAttachmentPresignedUrlResponseDto>> {
    const result = await this._presignAttachment.execute(
      ticketCode,
      this._requireTrackingToken(trackingToken),
      messageId,
      attachmentIndex,
    );
    return ApiResponseHelper.success(RESPONSE_MESSAGES.SUPPORT.ATTACHMENT_PRESIGNED, result);
  }

  private _requireTrackingToken(trackingToken: string | undefined): string {
    const normalizedToken = trackingToken?.trim();
    if (!normalizedToken) {
      throw new DomainException(ErrorCode.TOKEN_INVALID, SUPPORT_ERROR_MESSAGES.APPEAL_TOKEN_INVALID);
    }
    return normalizedToken;
  }
}
