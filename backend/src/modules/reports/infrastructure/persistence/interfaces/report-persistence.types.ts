import { Types } from 'mongoose';
import {
  ReportAiSignal,
  ReporterTrustTier,
  ReportReason,
  ReportSeverityRank,
  ReportSource,
  ReportStatus,
} from '../../../domain/enums/report.enums';
import {
  ReportClaimDetailsSnapshot,
  ReportEvidenceEntry,
  ReportResolution,
} from '../../../domain/interfaces/report.types';

export interface ReportPersistenceRecord {
  readonly _id: Types.ObjectId | string;
  readonly reportCode: string;
  readonly reporterId: string;
  readonly reportedUserId: string;
  readonly source: ReportSource;
  readonly sourceRefId: string | null;
  readonly reason: ReportReason;
  readonly description: string | null;
  readonly evidenceEntries: readonly ReportEvidenceEntry[];
  readonly severityRank: ReportSeverityRank;
  readonly aiSignal: ReportAiSignal;
  readonly queuePriorityScore: number;
  readonly reporterTrustTier: ReporterTrustTier;
  readonly urgentAlertSentAt: Date | null;
  readonly status: ReportStatus;
  readonly claimDetails: ReportClaimDetailsSnapshot;
  readonly resolution: ReportResolution | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ReportPersistenceWritePayload {
  readonly reportCode: string;
  readonly reporterId: string;
  readonly reportedUserId: string;
  readonly source: ReportSource;
  readonly sourceRefId: string | null;
  readonly reason: ReportReason;
  readonly description: string | null;
  readonly evidenceEntries: ReportEvidenceEntry[];
  readonly severityRank: ReportSeverityRank;
  readonly aiSignal: ReportAiSignal;
  readonly queuePriorityScore: number;
  readonly reporterTrustTier: ReporterTrustTier;
  readonly urgentAlertSentAt: Date | null;
  readonly status: ReportStatus;
  readonly claimDetails: ReportClaimDetailsSnapshot;
  readonly resolution: ReportResolution | null;
  readonly version: number;
}
