import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { REPORT_POLICY } from '../../../domain/constants/report.constants';
import {
  ReportAiSignal,
  ReportClaimStatus,
  ReporterTrustTier,
  ReportEvidenceScanStatus,
  ReportReason,
  ReportSanctionAction,
  ReportSeverityRank,
  ReportSource,
  ReportStatus,
} from '../../../domain/enums/report.enums';
import {
  ReportClaimDetailsSnapshot,
  ReportEvidenceEntry,
  ReportResolution,
} from '../../../domain/interfaces/report.types';

export type ReportDocument = ReportSchemaClass & Document;

@Schema({ timestamps: true, collection: 'reports' })
export class ReportSchemaClass {
  @Prop({ type: String, required: true, unique: true, trim: true })
  reportCode: string;

  @Prop({ type: String, required: true, index: true })
  reporterId: string;

  @Prop({ type: String, required: true, index: true })
  reportedUserId: string;

  @Prop({ type: String, enum: ReportSource, required: true })
  source: ReportSource;

  @Prop({ type: String, default: null })
  sourceRefId: string | null;

  @Prop({ type: String, enum: ReportReason, required: true })
  reason: ReportReason;

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({
    type: [
      {
        s3Key: { type: String, required: true },
        mimeType: { type: String, required: true },
        sizeBytes: { type: Number, required: true },
        scanStatus: { type: String, enum: ReportEvidenceScanStatus, required: true },
        submittedAt: { type: Date, required: true },
      },
    ],
    default: [],
    _id: false,
  })
  evidenceEntries: ReportEvidenceEntry[];

  @Prop({ type: Number, enum: ReportSeverityRank, required: true })
  severityRank: ReportSeverityRank;

  @Prop({ type: String, enum: ReportAiSignal, required: true, default: ReportAiSignal.NOT_EVALUATED })
  aiSignal: ReportAiSignal;

  @Prop({ type: Number, required: true })
  queuePriorityScore: number;

  @Prop({ type: String, enum: ReporterTrustTier, required: true })
  reporterTrustTier: ReporterTrustTier;

  @Prop({ type: Date, default: null })
  urgentAlertSentAt: Date | null;

  @Prop({ type: String, enum: ReportStatus, required: true, default: ReportStatus.PENDING })
  status: ReportStatus;

  @Prop({
    type: {
      status: { type: String, enum: ReportClaimStatus, required: true },
      claimedByAdminId: { type: String, default: null },
      claimedAt: { type: Date, default: null },
      claimExpiresAt: { type: Date, default: null },
    },
    required: true,
    _id: false,
  })
  claimDetails: ReportClaimDetailsSnapshot;

  @Prop({
    type: {
      actionTaken: { type: String, enum: [...Object.values(ReportSanctionAction), null], default: null },
      moderationNote: { type: String, default: null },
      resolvedByAdminId: { type: String, required: true },
      resolvedAt: { type: Date, required: true },
      parentResolutionReportId: { type: String, default: null },
    },
    default: null,
    _id: false,
  })
  resolution: ReportResolution | null;

  @Prop({ type: Number, required: true, default: REPORT_POLICY.INITIAL_VERSION })
  version: number;

  createdAt: Date;
  updatedAt: Date;
}

export const ReportSchema = SchemaFactory.createForClass(ReportSchemaClass);

ReportSchema.index({ status: 1, queuePriorityScore: -1, createdAt: 1 });
ReportSchema.index({ reportedUserId: 1, status: 1, createdAt: -1 });
ReportSchema.index({ reporterId: 1, reportedUserId: 1, status: 1 });
ReportSchema.index({ status: 1, 'claimDetails.status': 1, severityRank: 1, createdAt: 1 });
