import {
  ClassificationSource,
  ClassificationStatus,
  SubmissionChannel,
  SupportClassificationAction,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketCategory,
  TicketPriority,
} from '../enums/support.enums';

export interface SupportSafetyRuleDefinition {
  readonly key: string;
  readonly pattern: RegExp;
  readonly suggestedTopic: SupportTopic;
  readonly priority: TicketPriority;
  readonly safetyScore: number;
  readonly reason: string;
}

export interface DeterministicSafetyAssessment {
  isCriticalRisk: boolean;
  matchedRuleKey: string | null;
  suggestedTopic: SupportTopic | null;
  priority: TicketPriority | null;
  safetyScore: number;
  requiresImmediateSupervisorAlert: boolean;
  reason: string | null;
}

export interface PiiRedactionRule {
  readonly category: string;
  readonly pattern: RegExp;
  readonly replacement: string;
}

export interface PiiSanitizationResult {
  sanitizedSubject: string;
  sanitizedDescription: string;
  redactedCategories: string[];
  redactionCount: number;
  containsHighRiskSensitiveData: boolean;
  safeToSendExternally: boolean;
}

export interface TicketClassifierRequest {
  ticketId: string;
  ticketCode: string;
  sanitizedSubject: string;
  sanitizedDescription: string;
  submissionChannel: SubmissionChannel;
  hintCategory: TicketCategory | null;
}

export interface TicketClassificationPrediction {
  topic: SupportTopic;
  confidence: number;
  safetyScore: number;
  urgentScore: number;
  severityScore: number;
  source: ClassificationSource;
  model: string;
}

export interface SupportClassificationThresholds {
  confidenceThreshold: number;
  safetyThreshold: number;
  urgentThreshold?: number;
}

export interface SupportClassificationOutcome {
  action: SupportClassificationAction;
  topic: SupportTopic;
  priority: TicketPriority;
  confidence: number;
  safetyScore: number;
  urgentScore: number;
  severityScore: number;
  reason: string;
}

export interface ClassifyTicketResult {
  ticketId: string;
  classificationStatus: ClassificationStatus;
  topic: SupportTopic | null;
  category: TicketCategory | null;
  routingPool: SupportRoutingPoolKey | null;
  roundRobinPool: SupportRoutingPoolKey | null;
  priority: TicketPriority;
  isEscalated: boolean;
  requiresSupervisorAlert: boolean;
  source: ClassificationSource | null;
}
