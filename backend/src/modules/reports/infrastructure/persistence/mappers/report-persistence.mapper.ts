import { Report } from '../../../domain/entities/report.entity';
import { ReportClaimStatus } from '../../../domain/enums/report.enums';
import { ReportPersistenceRecord, ReportPersistenceWritePayload } from '../interfaces/report-persistence.types';

export class ReportPersistenceMapper {
  public static toDomain(doc: ReportPersistenceRecord): Report {
    return Report.reconstitute({
      id: typeof doc._id === 'string' ? doc._id : doc._id.toHexString(),
      reportCode: doc.reportCode,
      reporterId: doc.reporterId,
      reportedUserId: doc.reportedUserId,
      source: doc.source,
      sourceRefId: doc.sourceRefId ?? null,
      reason: doc.reason,
      description: doc.description ?? null,
      evidenceEntries: (doc.evidenceEntries ?? []).map((entry) => ({
        s3Key: entry.s3Key,
        mimeType: entry.mimeType,
        sizeBytes: entry.sizeBytes,
        scanStatus: entry.scanStatus,
        submittedAt: new Date(entry.submittedAt),
      })),
      severityRank: doc.severityRank,
      aiSignal: doc.aiSignal,
      queuePriorityScore: doc.queuePriorityScore,
      reporterTrustTier: doc.reporterTrustTier,
      urgentAlertSentAt: doc.urgentAlertSentAt ? new Date(doc.urgentAlertSentAt) : null,
      status: doc.status,
      claimDetails: {
        status: doc.claimDetails?.status ?? ReportClaimStatus.UNCLAIMED,
        claimedByAdminId: doc.claimDetails?.claimedByAdminId ?? null,
        claimedAt: doc.claimDetails?.claimedAt ? new Date(doc.claimDetails.claimedAt) : null,
        claimExpiresAt: doc.claimDetails?.claimExpiresAt ? new Date(doc.claimDetails.claimExpiresAt) : null,
      },
      resolution: doc.resolution
        ? {
            actionTaken: doc.resolution.actionTaken ?? null,
            moderationNote: doc.resolution.moderationNote ?? null,
            resolvedByAdminId: doc.resolution.resolvedByAdminId,
            resolvedAt: new Date(doc.resolution.resolvedAt),
            parentResolutionReportId: doc.resolution.parentResolutionReportId ?? null,
          }
        : null,
      version: doc.version,
      createdAt: new Date(doc.createdAt),
      updatedAt: new Date(doc.updatedAt),
    });
  }

  public static toDomainList(docs: readonly ReportPersistenceRecord[]): Report[] {
    return docs.map((doc) => ReportPersistenceMapper.toDomain(doc));
  }

  public static toPersistence(report: Report): ReportPersistenceWritePayload {
    const snapshot = report.toJSON();
    return {
      reportCode: snapshot.reportCode,
      reporterId: snapshot.reporterId,
      reportedUserId: snapshot.reportedUserId,
      source: snapshot.source,
      sourceRefId: snapshot.sourceRefId,
      reason: snapshot.reason,
      description: snapshot.description,
      evidenceEntries: snapshot.evidenceEntries.map((entry) => ({
        s3Key: entry.s3Key,
        mimeType: entry.mimeType,
        sizeBytes: entry.sizeBytes,
        scanStatus: entry.scanStatus,
        submittedAt: new Date(entry.submittedAt.getTime()),
      })),
      severityRank: snapshot.severityRank,
      aiSignal: snapshot.aiSignal,
      queuePriorityScore: snapshot.queuePriorityScore,
      reporterTrustTier: snapshot.reporterTrustTier,
      urgentAlertSentAt: snapshot.urgentAlertSentAt,
      status: snapshot.status,
      claimDetails: snapshot.claimDetails,
      resolution: snapshot.resolution,
      version: snapshot.version,
    };
  }
}
