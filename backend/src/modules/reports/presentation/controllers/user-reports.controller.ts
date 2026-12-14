import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, UploadedFiles, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { UserSessionGuard } from '../../../../shared/infrastructure/security/guards/user-session.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { UploadFiles } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { CreateReportDto } from '../../application/dtos/create-report.dto';
import { CreateReportResponseDto } from '../../application/dtos/report-response.dto';
import { CREATE_REPORT_USE_CASE, ICreateReportUseCase } from '../../application/interfaces/report-use-cases.interface';
import { REPORT_POLICY } from '../../domain/constants/report.constants';

@Controller(API_ENDPOINTS.REPORTS.BASE)
@UseGuards(JwtAuthGuard, UserSessionGuard)
export class UserReportsController {
  constructor(
    @Inject(CREATE_REPORT_USE_CASE)
    private readonly createReportUseCase: ICreateReportUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UploadFiles(
    REPORT_POLICY.EVIDENCE_UPLOAD_FIELD,
    REPORT_POLICY.MAX_EVIDENCE_PER_REPORT,
    REPORT_POLICY.MAX_EVIDENCE_SIZE_BYTES,
  )
  public async createReport(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateReportDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<ApiResponse<CreateReportResponseDto>> {
    const evidenceBuffers = (files ?? []).map((file) => file.buffer);
    const result = await this.createReportUseCase.execute({
      reporterId: req.user.userId,
      dto,
      evidenceBuffers,
    });

    const message = result.appendedToExisting
      ? RESPONSE_MESSAGES.REPORTS.APPENDED
      : RESPONSE_MESSAGES.REPORTS.SUBMITTED;
    return ApiResponseHelper.success(message, result);
  }
}
