import { ReportChatCallContextDto } from '../../../chat/application/dtos/chat-report-context.dto';
import { PublicProfileSummaryDto } from '../../../users/application/interfaces/public-profile-facade.interface';
import { Report } from '../../domain/entities/report.entity';
import { ReportSanctionAction } from '../../domain/enums/report.enums';
import { ReportEvidenceEntry, ReportQueuePageResult } from '../../domain/interfaces/report.types';
import {
  AdminReportDetailResponseDto,
  AdminReportEvidencePresignedDto,
  AdminReportQueueItemDto,
  AdminReportQueueResponseDto,
  ResolveReportResponseDto,
} from '../dtos/admin-report.dto';
import { CreateReportResponseDto, ReportSummaryResponseDto } from '../dtos/report-response.dto';

export class ReportDtoMapper {
  public static toSummaryResponseDto(report: Report): ReportSummaryResponseDto {
    const snapshot = report.toJSON();
    return {
      id: snapshot.id,
      reportCode: snapshot.reportCode,
      reporterId: snapshot.reporterId,
      reportedUserId: snapshot.reportedUserId,
      source: snapshot.source,
      sourceRefId: snapshot.sourceRefId,
      reason: snapshot.reason,
      description: snapshot.description,
      evidenceCount: snapshot.evidenceEntries.length,
      evidenceEntries: snapshot.evidenceEntries.map((entry) => ({
        s3Key: entry.s3Key,
        mimeType: entry.mimeType,
        sizeBytes: entry.sizeBytes,
        scanStatus: entry.scanStatus,
        submittedAt: entry.submittedAt,
      })),
      severityRank: snapshot.severityRank,
      aiSignal: snapshot.aiSignal,
      queuePriorityScore: snapshot.queuePriorityScore,
      reporterTrustTier: snapshot.reporterTrustTier,
      status: snapshot.status,
      claimDetails: {
        status: snapshot.claimDetails.status,
        claimedByAdminId: snapshot.claimDetails.claimedByAdminId,
        claimedAt: snapshot.claimDetails.claimedAt,
        claimExpiresAt: snapshot.claimDetails.claimExpiresAt,
      },
      resolution: snapshot.resolution
        ? {
            actionTaken: snapshot.resolution.actionTaken,
            moderationNote: snapshot.resolution.moderationNote,
            resolvedByAdminId: snapshot.resolution.resolvedByAdminId,
            resolvedAt: snapshot.resolution.resolvedAt,
            parentResolutionReportId: snapshot.resolution.parentResolutionReportId,
          }
        : null,
      createdAt: snapshot.createdAt,
      updatedAt: snapshot.updatedAt,
    };
  }

  public static toSummaryResponseDtoList(reports: readonly Report[]): ReportSummaryResponseDto[] {
    return reports.map((report) => ReportDtoMapper.toSummaryResponseDto(report));
  }

  public static toCreateResponseDto(
    report: Report,
    appendedToExisting: boolean,
    blockedUser: boolean,
  ): CreateReportResponseDto {
    return {
      report: ReportDtoMapper.toSummaryResponseDto(report),
      appendedToExisting,
      blockedUser,
    };
  }

  public static toAdminQueueItemDto(report: Report, openReportCount: number, now: Date): AdminReportQueueItemDto {
    return {
      report: ReportDtoMapper.toSummaryResponseDto(report),
      openReportCount,
      isUrgentUnclaimed: report.isUrgentUnclaimed(now),
    };
  }

  public static toAdminQueueResponseDto(
    pageResult: ReportQueuePageResult<Report>,
    openCounts: Readonly<Record<string, number>>,
    now: Date,
  ): AdminReportQueueResponseDto {
    return {
      items: pageResult.items.map((report) =>
        ReportDtoMapper.toAdminQueueItemDto(report, openCounts[report.reportedUserId] ?? 0, now),
      ),
      page: pageResult.page,
      limit: pageResult.limit,
      total: pageResult.total,
      totalPages: pageResult.totalPages,
    };
  }

  public static toAdminDetailResponseDto(params: {
    readonly report: Report;
    readonly openReportCount: number;
    readonly now: Date;
    readonly platformContext: ReportChatCallContextDto | null;
    readonly reportedUserProfile: PublicProfileSummaryDto | null;
    readonly reporterProfile: PublicProfileSummaryDto | null;
    readonly presignedEvidence: readonly AdminReportEvidencePresignedDto[];
    readonly otherOpenReports: readonly Report[];
    readonly pastReportHistory: readonly Report[];
  }): AdminReportDetailResponseDto {
    return {
      report: ReportDtoMapper.toSummaryResponseDto(params.report),
      openReportCount: params.openReportCount,
      isUrgentUnclaimed: params.report.isUrgentUnclaimed(params.now),
      platformContext: params.platformContext,
      reportedUserProfile: params.reportedUserProfile,
      reporterProfile: params.reporterProfile,
      presignedEvidence: params.presignedEvidence,
      otherOpenReports: ReportDtoMapper.toSummaryResponseDtoList(params.otherOpenReports),
      pastReportHistory: ReportDtoMapper.toSummaryResponseDtoList(params.pastReportHistory),
    };
  }

  public static toEvidencePresignedDto(
    entry: ReportEvidenceEntry,
    downloadUrl: string | null,
  ): AdminReportEvidencePresignedDto {
    return {
      s3Key: entry.s3Key,
      mimeType: entry.mimeType,
      sizeBytes: entry.sizeBytes,
      scanStatus: entry.scanStatus,
      submittedAt: entry.submittedAt,
      downloadUrl,
    };
  }

  public static toResolveResponseDto(
    report: Report,
    bulkClosedReportIds: readonly string[],
    appliedSanction: ReportSanctionAction | null,
  ): ResolveReportResponseDto {
    return {
      report: ReportDtoMapper.toSummaryResponseDto(report),
      bulkClosedReportIds,
      appliedSanction,
    };
  }
}
