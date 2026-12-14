import { Decisions, GoogleGenAI } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  IReportAiTriagePort,
  ReportAiTriageInput,
  ReportAiTriageResult,
} from '../../application/interfaces/report-ai-triage.port';
import { ReportAiSignal, ReportSeverityRank } from '../../domain/enums/report.enums';
import {
  REPORT_AI_DECISION_CRITERIA,
  REPORT_AI_QUESTION_KEYS,
  REPORT_AI_TRIAGE_CONFIG,
} from '../constants/report-adapters.constant';

@Injectable()
export class GeminiReportTriageAdapter implements IReportAiTriagePort {
  private readonly _logger = new Logger(GeminiReportTriageAdapter.name);
  private readonly _client: GoogleGenAI | null;
  private readonly _modelName: string;
  private readonly _timeoutMs: number;

  constructor() {
    const apiKey = EnvConfig.gemini.apiKey?.trim();
    this._client = apiKey ? new GoogleGenAI({ apiKey, apiVersion: REPORT_AI_TRIAGE_CONFIG.API_VERSION }) : null;
    this._modelName = EnvConfig.gemini.supportDecisionModel;
    this._timeoutMs = EnvConfig.gemini.supportClassifierTimeoutMs;
  }

  public async triageReportText(input: ReportAiTriageInput): Promise<ReportAiTriageResult> {
    const trimmedDescription = input.sanitizedDescription.trim();
    if (!this._client || !trimmedDescription) {
      return this.buildFallbackResult(input.baselineSeverityRank);
    }

    const model = this._modelName.startsWith(REPORT_AI_TRIAGE_CONFIG.MODEL_PREFIX)
      ? this._modelName
      : `${REPORT_AI_TRIAGE_CONFIG.MODEL_PREFIX}${this._modelName}`;

    const promptInput = [
      `ReportSource: ${input.source}`,
      `SelectedReason: ${input.reason}`,
      `BaselineSeverityRank: ${input.baselineSeverityRank}`,
      `Description: ${trimmedDescription}`,
    ].join('\n');

    try {
      const response = await this._client.decisions.create(
        {
          api_version: REPORT_AI_TRIAGE_CONFIG.API_VERSION,
          model,
          input: promptInput,
          questions: {
            [REPORT_AI_QUESTION_KEYS.HAS_THREAT_OR_EXTORTION]: {
              type: 'noul',
              instructions: REPORT_AI_DECISION_CRITERIA.HAS_THREAT_OR_EXTORTION.instructions,
              criteria: {
                true_description: REPORT_AI_DECISION_CRITERIA.HAS_THREAT_OR_EXTORTION.trueDescription,
                false_description: REPORT_AI_DECISION_CRITERIA.HAS_THREAT_OR_EXTORTION.falseDescription,
              },
            },
            [REPORT_AI_QUESTION_KEYS.HAS_HARASSMENT_OR_HATE]: {
              type: 'noul',
              instructions: REPORT_AI_DECISION_CRITERIA.HAS_HARASSMENT_OR_HATE.instructions,
              criteria: {
                true_description: REPORT_AI_DECISION_CRITERIA.HAS_HARASSMENT_OR_HATE.trueDescription,
                false_description: REPORT_AI_DECISION_CRITERIA.HAS_HARASSMENT_OR_HATE.falseDescription,
              },
            },
            [REPORT_AI_QUESTION_KEYS.MATCHES_CLAIMED_SEVERITY]: {
              type: 'noul',
              instructions: REPORT_AI_DECISION_CRITERIA.MATCHES_CLAIMED_SEVERITY.instructions,
              criteria: {
                true_description: REPORT_AI_DECISION_CRITERIA.MATCHES_CLAIMED_SEVERITY.trueDescription,
                false_description: REPORT_AI_DECISION_CRITERIA.MATCHES_CLAIMED_SEVERITY.falseDescription,
              },
            },
            [REPORT_AI_QUESTION_KEYS.RECOMMENDED_SEVERITY]: {
              type: 'score',
              instructions: REPORT_AI_DECISION_CRITERIA.RECOMMENDED_SEVERITY.instructions,
              criteria: [...REPORT_AI_DECISION_CRITERIA.RECOMMENDED_SEVERITY.criteria],
            },
          },
        },
        {
          timeout_ms: this._timeoutMs,
          fetch_options: { signal: AbortSignal.timeout(this._timeoutMs) },
        },
      );

      return this.interpretResponse(response, input.baselineSeverityRank, input.reportCode);
    } catch (error: unknown) {
      this._logger.warn(`Report AI triage failed for ${input.reportCode}: ${getErrorMessage(error)}`);
      return this.buildFallbackResult(input.baselineSeverityRank);
    }
  }

  private interpretResponse(
    response: Decisions.CreateDecisionResponse,
    baselineSeverityRank: ReportSeverityRank,
    reportCode: string,
  ): ReportAiTriageResult {
    const answers = response.answers;
    if (!answers) {
      this._logger.warn(`Report AI triage returned empty answers for ${reportCode}.`);
      return this.buildFallbackResult(baselineSeverityRank);
    }

    const threatAnswer = answers[REPORT_AI_QUESTION_KEYS.HAS_THREAT_OR_EXTORTION];
    const harassmentAnswer = answers[REPORT_AI_QUESTION_KEYS.HAS_HARASSMENT_OR_HATE];
    const mismatchAnswer = answers[REPORT_AI_QUESTION_KEYS.MATCHES_CLAIMED_SEVERITY];
    const severityAnswer = answers[REPORT_AI_QUESTION_KEYS.RECOMMENDED_SEVERITY];

    const threatScore =
      threatAnswer?.type === 'noul' ? threatAnswer.noul : REPORT_AI_TRIAGE_CONFIG.DEFAULT_NOUL_ABSENT_SCORE;
    const harassmentScore =
      harassmentAnswer?.type === 'noul' ? harassmentAnswer.noul : REPORT_AI_TRIAGE_CONFIG.DEFAULT_NOUL_ABSENT_SCORE;
    const matchScore =
      mismatchAnswer?.type === 'noul' ? mismatchAnswer.noul : REPORT_AI_TRIAGE_CONFIG.DEFAULT_NOUL_MATCH_SCORE;
    const rawSeverityScore =
      severityAnswer?.type === 'score'
        ? Math.min(
            REPORT_AI_TRIAGE_CONFIG.MAX_SEVERITY_SCORE,
            Math.max(REPORT_AI_TRIAGE_CONFIG.MIN_SEVERITY_SCORE, severityAnswer.score),
          )
        : Number(baselineSeverityRank);

    const recommendedRank = this.mapScoreToSeverityRank(rawSeverityScore);

    if (
      baselineSeverityRank < ReportSeverityRank.CRITICAL &&
      (threatScore >= REPORT_AI_TRIAGE_CONFIG.THREAT_UPGRADE_THRESHOLD ||
        recommendedRank === ReportSeverityRank.CRITICAL)
    ) {
      return {
        aiSignal: ReportAiSignal.UPGRADED_HIDDEN_RISK,
        recommendedSeverityRank: ReportSeverityRank.CRITICAL,
        usedFallback: false,
      };
    }

    if (
      baselineSeverityRank >= ReportSeverityRank.HIGH &&
      matchScore < REPORT_AI_TRIAGE_CONFIG.MISMATCH_LOW_THRESHOLD &&
      threatScore < REPORT_AI_TRIAGE_CONFIG.THREAT_UPGRADE_THRESHOLD &&
      harassmentScore < REPORT_AI_TRIAGE_CONFIG.THREAT_UPGRADE_THRESHOLD
    ) {
      return {
        aiSignal: ReportAiSignal.MISMATCH_OR_LOW_SIGNAL,
        recommendedSeverityRank: baselineSeverityRank,
        usedFallback: false,
      };
    }

    const effectiveRank = recommendedRank > baselineSeverityRank ? recommendedRank : baselineSeverityRank;
    return {
      aiSignal: ReportAiSignal.CONFIRMED,
      recommendedSeverityRank: effectiveRank,
      usedFallback: false,
    };
  }

  private mapScoreToSeverityRank(score: number): ReportSeverityRank {
    if (score >= REPORT_AI_TRIAGE_CONFIG.CRITICAL_SCORE_THRESHOLD) {
      return ReportSeverityRank.CRITICAL;
    }
    if (score >= REPORT_AI_TRIAGE_CONFIG.HIGH_SCORE_THRESHOLD) {
      return ReportSeverityRank.HIGH;
    }
    if (score >= REPORT_AI_TRIAGE_CONFIG.MEDIUM_SCORE_THRESHOLD) {
      return ReportSeverityRank.MEDIUM;
    }
    return ReportSeverityRank.LOW;
  }

  private buildFallbackResult(baselineSeverityRank: ReportSeverityRank): ReportAiTriageResult {
    return {
      aiSignal: ReportAiSignal.NOT_EVALUATED,
      recommendedSeverityRank: baselineSeverityRank,
      usedFallback: true,
    };
  }
}
