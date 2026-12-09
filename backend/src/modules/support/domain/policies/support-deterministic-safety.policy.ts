import { SUPPORT_SAFETY_RULES } from '../constants/support-safety.constant';
import { DeterministicSafetyAssessment, SupportSafetyRuleDefinition } from '../interfaces/support-classification.types';

export class SupportDeterministicSafetyPolicy {
  public static assess(subject: string, description: string): DeterministicSafetyAssessment {
    const combinedText = `${subject ?? ''}\n${description ?? ''}`.replace(/\s+/g, ' ').trim();
    if (!combinedText) {
      return SupportDeterministicSafetyPolicy._safeAssessment();
    }

    let highestMatch: SupportSafetyRuleDefinition | null = null;
    for (const rule of SUPPORT_SAFETY_RULES) {
      if (rule.pattern.test(combinedText)) {
        if (!highestMatch || rule.safetyScore > highestMatch.safetyScore) {
          highestMatch = rule;
        }
      }
    }

    if (!highestMatch) {
      return SupportDeterministicSafetyPolicy._safeAssessment();
    }

    return {
      isCriticalRisk: true,
      matchedRuleKey: highestMatch.key,
      suggestedTopic: highestMatch.suggestedTopic,
      priority: highestMatch.priority,
      safetyScore: highestMatch.safetyScore,
      requiresImmediateSupervisorAlert: true,
      reason: highestMatch.reason,
    };
  }

  private static _safeAssessment(): DeterministicSafetyAssessment {
    return {
      isCriticalRisk: false,
      matchedRuleKey: null,
      suggestedTopic: null,
      priority: null,
      safetyScore: 0,
      requiresImmediateSupervisorAlert: false,
      reason: null,
    };
  }
}
