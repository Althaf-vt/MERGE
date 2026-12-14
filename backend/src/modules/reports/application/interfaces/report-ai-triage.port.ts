import { ReportAiSignal, ReportReason, ReportSeverityRank, ReportSource } from '../../domain/enums/report.enums';

export const REPORT_AI_TRIAGE_PORT = Symbol('REPORT_AI_TRIAGE_PORT');

export interface ReportAiTriageInput {
  readonly reportCode: string;
  readonly source: ReportSource;
  readonly reason: ReportReason;
  readonly sanitizedDescription: string;
  readonly baselineSeverityRank: ReportSeverityRank;
}

export interface ReportAiTriageResult {
  readonly aiSignal: ReportAiSignal;
  readonly recommendedSeverityRank: ReportSeverityRank;
  readonly usedFallback: boolean;
}

export interface IReportAiTriagePort {
  triageReportText(input: ReportAiTriageInput): Promise<ReportAiTriageResult>;
}
