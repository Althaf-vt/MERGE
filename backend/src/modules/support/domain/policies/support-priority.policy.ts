import {
  SUPPORT_CLASSIFICATION_POLICY,
  SUPPORT_HIGH_URGENCY_BLOCKING_TOPICS,
} from '../constants/support-classification.constant';
import { SUPPORT_TOPIC_TO_CATEGORY } from '../constants/support.constants';
import { SupportClassificationAction, SupportTopic, TicketCategory, TicketPriority } from '../enums/support.enums';
import {
  SupportClassificationOutcome,
  SupportClassificationThresholds,
  TicketClassificationPrediction,
} from '../interfaces/support-classification.types';

export class SupportPriorityPolicy {
  public static evaluate(
    prediction: TicketClassificationPrediction,
    thresholds?: Partial<SupportClassificationThresholds>,
  ): SupportClassificationOutcome {
    const confidenceThreshold =
      thresholds?.confidenceThreshold ?? SUPPORT_CLASSIFICATION_POLICY.DEFAULT_CONFIDENCE_THRESHOLD;
    const safetyThreshold = thresholds?.safetyThreshold ?? SUPPORT_CLASSIFICATION_POLICY.DEFAULT_SAFETY_THRESHOLD;
    const urgentThreshold = thresholds?.urgentThreshold ?? SUPPORT_CLASSIFICATION_POLICY.DEFAULT_URGENT_THRESHOLD;

    if (prediction.safetyScore >= safetyThreshold || prediction.topic === SupportTopic.SAFETY_URGENT_SAFETY) {
      const isSafetyCategory = SUPPORT_TOPIC_TO_CATEGORY[prediction.topic] === TicketCategory.SAFETY_AND_APPEALS;
      const isConfidentSafetyTopic = isSafetyCategory && prediction.confidence >= confidenceThreshold;

      return {
        action: isConfidentSafetyTopic
          ? SupportClassificationAction.CLASSIFIED
          : SupportClassificationAction.ESCALATE_P0,
        topic: prediction.topic,
        priority: TicketPriority.P0,
        confidence: prediction.confidence,
        safetyScore: prediction.safetyScore,
        urgentScore: prediction.urgentScore,
        severityScore: prediction.severityScore,
        reason: isConfidentSafetyTopic
          ? 'High-confidence safety classification triggered immediate P0 routing.'
          : 'Safety threshold triggered immediate P0 escalation requiring topic triage.',
      };
    }

    const priority = SupportPriorityPolicy._determineNonP0Priority(prediction, urgentThreshold);

    if (prediction.confidence < confidenceThreshold) {
      return {
        action: SupportClassificationAction.NEEDS_MANUAL_TRIAGE,
        topic: prediction.topic,
        priority,
        confidence: prediction.confidence,
        safetyScore: prediction.safetyScore,
        urgentScore: prediction.urgentScore,
        severityScore: prediction.severityScore,
        reason: 'Classification confidence below automated routing threshold.',
      };
    }

    return {
      action: SupportClassificationAction.CLASSIFIED,
      topic: prediction.topic,
      priority,
      confidence: prediction.confidence,
      safetyScore: prediction.safetyScore,
      urgentScore: prediction.urgentScore,
      severityScore: prediction.severityScore,
      reason: 'Automated classification passed confidence and safety thresholds.',
    };
  }

  private static _determineNonP0Priority(
    prediction: TicketClassificationPrediction,
    urgentThreshold: number,
  ): TicketPriority {
    if (
      prediction.severityScore >= SUPPORT_CLASSIFICATION_POLICY.HIGH_SEVERITY_MIN_SCORE ||
      prediction.topic === SupportTopic.SAFETY_THREAT_OR_HARASSMENT ||
      prediction.topic === SupportTopic.SAFETY_ACCOUNT_TAKEOVER ||
      (prediction.urgentScore >= urgentThreshold && SUPPORT_HIGH_URGENCY_BLOCKING_TOPICS.has(prediction.topic))
    ) {
      return TicketPriority.P1;
    }

    const category = SUPPORT_TOPIC_TO_CATEGORY[prediction.topic];
    if (
      prediction.severityScore >= SUPPORT_CLASSIFICATION_POLICY.MEDIUM_SEVERITY_MIN_SCORE ||
      prediction.urgentScore >= urgentThreshold ||
      category === TicketCategory.BILLING_PAYMENTS ||
      category === TicketCategory.KYC_VERIFICATION ||
      category === TicketCategory.SAFETY_AND_APPEALS ||
      prediction.topic === SupportTopic.GENERAL_APP_BUG
    ) {
      return TicketPriority.P2;
    }

    return TicketPriority.P3;
  }
}
