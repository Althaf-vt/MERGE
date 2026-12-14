import { Report } from '../../domain/entities/report.entity';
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
}
