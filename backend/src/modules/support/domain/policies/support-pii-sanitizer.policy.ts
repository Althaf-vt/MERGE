import { SUPPORT_EXTERNAL_AI_LIMITS, SUPPORT_PII_REDACTION_PIPELINE } from '../constants/support-safety.constant';
import { PiiSanitizationResult } from '../interfaces/support-classification.types';

export class SupportPiiSanitizerPolicy {
  public static sanitize(subject: string, description: string): PiiSanitizationResult {
    const rawCombined = `${subject ?? ''} ${description ?? ''}`.replace(/\s+/g, ' ').trim();
    const containsHighRiskSensitiveData = SUPPORT_EXTERNAL_AI_LIMITS.HIGH_RISK_SENSITIVE_MARKER.test(rawCombined);

    const categories = new Set<string>();
    const subjectResult = SupportPiiSanitizerPolicy._redactText(
      subject ?? '',
      SUPPORT_EXTERNAL_AI_LIMITS.MAX_SUBJECT_CHARS,
      categories,
    );
    const descriptionResult = SupportPiiSanitizerPolicy._redactText(
      description ?? '',
      SUPPORT_EXTERNAL_AI_LIMITS.MAX_DESCRIPTION_CHARS,
      categories,
    );

    const redactionCount = subjectResult.count + descriptionResult.count;
    const meaningfulContent = `${subjectResult.text} ${descriptionResult.text}`
      .replace(SUPPORT_EXTERNAL_AI_LIMITS.REDACTED_PLACEHOLDER_PATTERN, '')
      .replace(/\s+/g, ' ')
      .trim();
    const hasMeaningfulContent = meaningfulContent.length >= SUPPORT_EXTERNAL_AI_LIMITS.MIN_MEANINGFUL_CHARS;

    return {
      sanitizedSubject: subjectResult.text,
      sanitizedDescription: descriptionResult.text,
      redactedCategories: Array.from(categories),
      redactionCount,
      containsHighRiskSensitiveData,
      safeToSendExternally: hasMeaningfulContent && !containsHighRiskSensitiveData,
    };
  }

  private static _redactText(
    input: string,
    maxLength: number,
    categories: Set<string>,
  ): { text: string; count: number } {
    let text = input.replace(/\s+/g, ' ').trim();
    let count = 0;

    for (const rule of SUPPORT_PII_REDACTION_PIPELINE) {
      const statelessRegex = new RegExp(rule.pattern.source, rule.pattern.flags);
      const matches = text.match(statelessRegex);
      if (matches && matches.length > 0) {
        count += matches.length;
        categories.add(rule.category);
        text = text.replace(statelessRegex, rule.replacement);
      }
    }

    if (text.length > maxLength) {
      text = text.slice(0, maxLength).trim();
    }

    return { text, count };
  }
}
