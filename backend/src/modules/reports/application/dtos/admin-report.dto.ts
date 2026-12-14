import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { ReportChatCallContextDto } from '../../../chat/application/dtos/chat-report-context.dto';
import { PublicProfileSummaryDto } from '../../../users/application/interfaces/public-profile-facade.interface';
import { FacadeSuspensionUnit } from '../../../users/application/interfaces/user-management-facade.interface';
import { REPORT_PAGINATION_DEFAULTS, REPORT_POLICY } from '../../domain/constants/report.constants';
import {
  ReportClaimStatus,
  ReportEvidenceScanStatus,
  ReportResolutionDecision,
  ReportSanctionAction,
  ReportSeverityRank,
  ReportSource,
  ReportStatus,
} from '../../domain/enums/report.enums';
import { ReportSummaryResponseDto } from './report-response.dto';

export class GetAdminReportsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(REPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE)
  public page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(REPORT_PAGINATION_DEFAULTS.MIN_LIMIT)
  @Max(REPORT_PAGINATION_DEFAULTS.MAX_LIMIT)
  public limit?: number;

  @IsOptional()
  @IsEnum(ReportStatus)
  public status?: ReportStatus;

  @IsOptional()
  @IsEnum(ReportClaimStatus)
  public claimStatus?: ReportClaimStatus;

  @IsOptional()
  @Type(() => Number)
  @IsEnum(ReportSeverityRank)
  public severityRank?: ReportSeverityRank;

  @IsOptional()
  @IsEnum(ReportSource)
  public source?: ReportSource;

  @IsOptional()
  @IsString()
  public claimedByAdminId?: string;
}

export class ResolveReportDto {
  @IsEnum(ReportResolutionDecision)
  public decision!: ReportResolutionDecision;

  @ValidateIf((dto: ResolveReportDto) => dto.decision === ReportResolutionDecision.SANCTION)
  @IsEnum(ReportSanctionAction)
  public actionTaken?: ReportSanctionAction;

  @ValidateIf(
    (dto: ResolveReportDto) =>
      dto.decision === ReportResolutionDecision.SANCTION && dto.actionTaken === ReportSanctionAction.SUSPEND,
  )
  @Type(() => Number)
  @IsInt()
  @Min(REPORT_POLICY.MIN_SUSPENSION_DURATION)
  public suspensionDuration?: number;

  @ValidateIf(
    (dto: ResolveReportDto) =>
      dto.decision === ReportResolutionDecision.SANCTION && dto.actionTaken === ReportSanctionAction.SUSPEND,
  )
  @IsIn(REPORT_POLICY.ALLOWED_SUSPENSION_UNITS)
  public suspensionUnit?: FacadeSuspensionUnit;

  @ValidateIf(
    (dto: ResolveReportDto) =>
      dto.decision !== ReportResolutionDecision.DISMISS_NO_VIOLATION || dto.moderationNote !== undefined,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(REPORT_POLICY.MODERATION_NOTE_MAX_LENGTH)
  public moderationNote?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  public relatedReportIdsToClose?: string[];
}

export interface AdminReportQueueItemDto {
  readonly report: ReportSummaryResponseDto;
  readonly openReportCount: number;
  readonly isUrgentUnclaimed: boolean;
}

export interface AdminReportQueueResponseDto {
  readonly items: readonly AdminReportQueueItemDto[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface AdminReportEvidencePresignedDto {
  readonly s3Key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly scanStatus: ReportEvidenceScanStatus;
  readonly submittedAt: Date;
  readonly downloadUrl: string | null;
}

export interface AdminReportDetailResponseDto {
  readonly report: ReportSummaryResponseDto;
  readonly openReportCount: number;
  readonly isUrgentUnclaimed: boolean;
  readonly platformContext: ReportChatCallContextDto | null;
  readonly reportedUserProfile: PublicProfileSummaryDto | null;
  readonly reporterProfile: PublicProfileSummaryDto | null;
  readonly presignedEvidence: readonly AdminReportEvidencePresignedDto[];
  readonly otherOpenReports: readonly ReportSummaryResponseDto[];
  readonly pastReportHistory: readonly ReportSummaryResponseDto[];
}

export interface ResolveReportResponseDto {
  readonly report: ReportSummaryResponseDto;
  readonly bulkClosedReportIds: readonly string[];
  readonly appliedSanction: ReportSanctionAction | null;
}
