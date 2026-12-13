import { SupportTicket } from '../../entities/support-ticket.entity';
import {
  ClassificationSource,
  ClassificationStatus,
  SubmissionChannel,
  SupportClassificationAction,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketCategory,
  TicketPriority,
} from '../../enums/support.enums';
import { TicketClassificationPrediction } from '../../interfaces/support-classification.types';
import { SupportClassificationRoutingPolicy } from '../support-classification-routing.policy';
import { SupportDeterministicSafetyPolicy } from '../support-deterministic-safety.policy';
import { SupportPiiSanitizerPolicy } from '../support-pii-sanitizer.policy';
import { SupportPriorityPolicy } from '../support-priority.policy';

function makePrediction(overrides: Partial<TicketClassificationPrediction> = {}): TicketClassificationPrediction {
  return {
    topic: SupportTopic.GENERAL_OTHER_INQUIRY,
    confidence: 0.9,
    safetyScore: 0.05,
    urgentScore: 0.1,
    severityScore: 0,
    source: ClassificationSource.PRIMARY_AI,
    model: 'gemini-decision-1',
    ...overrides,
  };
}

describe('Support classifier domain policies', () => {
  describe('SupportClassificationRoutingPolicy', () => {
    it.each<[SupportTopic, TicketCategory]>([
      [SupportTopic.ACCOUNT_LOGIN_LOCKOUT, TicketCategory.ACCOUNT_ACCESS],
      [SupportTopic.ACCOUNT_PASSWORD_RESET, TicketCategory.ACCOUNT_ACCESS],
      [SupportTopic.ACCOUNT_EMAIL_OR_PROFILE, TicketCategory.ACCOUNT_ACCESS],
      [SupportTopic.KYC_SUBMISSION_FAILED, TicketCategory.KYC_VERIFICATION],
      [SupportTopic.KYC_PENDING_REVIEW, TicketCategory.KYC_VERIFICATION],
      [SupportTopic.KYC_REJECTION_APPEAL, TicketCategory.KYC_VERIFICATION],
      [SupportTopic.BILLING_PAYMENT_FAILED, TicketCategory.BILLING_PAYMENTS],
      [SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE, TicketCategory.BILLING_PAYMENTS],
      [SupportTopic.BILLING_CREDITS_MISSING, TicketCategory.BILLING_PAYMENTS],
      [SupportTopic.BILLING_REFUND_OR_INVOICE, TicketCategory.BILLING_PAYMENTS],
      [SupportTopic.SCENE_PARTNER_SESSION_ISSUE, TicketCategory.SCENE_PARTNER],
      [SupportTopic.SCENE_PARTNER_FEEDBACK_OR_AUDIO, TicketCategory.SCENE_PARTNER],
      [SupportTopic.LUMEN_QUOTA_OR_SCHEDULE, TicketCategory.LUMEN_MATCHMAKING],
      [SupportTopic.LUMEN_MATCH_QUALITY, TicketCategory.LUMEN_MATCHMAKING],
      [SupportTopic.SAFETY_BAN_OR_SUSPENSION_APPEAL, TicketCategory.SAFETY_AND_APPEALS],
      [SupportTopic.SAFETY_THREAT_OR_HARASSMENT, TicketCategory.SAFETY_AND_APPEALS],
      [SupportTopic.SAFETY_ACCOUNT_TAKEOVER, TicketCategory.SAFETY_AND_APPEALS],
      [SupportTopic.SAFETY_URGENT_SAFETY, TicketCategory.SAFETY_AND_APPEALS],
      [SupportTopic.GENERAL_APP_BUG, TicketCategory.GENERAL_TECHNICAL],
      [SupportTopic.GENERAL_OTHER_INQUIRY, TicketCategory.GENERAL_TECHNICAL],
    ])('maps topic %s to category %s', (topic, category) => {
      expect(SupportClassificationRoutingPolicy.categoryForTopic(topic)).toBe(category);
    });

    it.each<[TicketCategory, SupportRoutingPoolKey]>([
      [TicketCategory.ACCOUNT_ACCESS, SupportRoutingPoolKey.ACCOUNT],
      [TicketCategory.KYC_VERIFICATION, SupportRoutingPoolKey.KYC],
      [TicketCategory.BILLING_PAYMENTS, SupportRoutingPoolKey.BILLING],
      [TicketCategory.SCENE_PARTNER, SupportRoutingPoolKey.SCENE_PARTNER],
      [TicketCategory.LUMEN_MATCHMAKING, SupportRoutingPoolKey.LUMEN],
      [TicketCategory.SAFETY_AND_APPEALS, SupportRoutingPoolKey.SAFETY],
      [TicketCategory.GENERAL_TECHNICAL, SupportRoutingPoolKey.GENERAL],
    ])('routes category %s to pool %s', (category, pool) => {
      expect(SupportClassificationRoutingPolicy.poolForCategory(category)).toBe(pool);
    });
  });

  describe('SupportDeterministicSafetyPolicy', () => {
    it('flags self-harm and blackmail indicators as immediate P0 critical risks', () => {
      const selfHarm = SupportDeterministicSafetyPolicy.assess('Help', 'I feel hopeless and want to kill myself');
      expect(selfHarm.isCriticalRisk).toBe(true);
      expect(selfHarm.priority).toBe(TicketPriority.P0);
      expect(selfHarm.requiresImmediateSupervisorAlert).toBe(true);
      expect(selfHarm.suggestedTopic).toBe(SupportTopic.SAFETY_URGENT_SAFETY);

      const extortion = SupportDeterministicSafetyPolicy.assess(
        'Urgent',
        'Someone is trying to blackmail me and leak my nudes',
      );
      expect(extortion.isCriticalRisk).toBe(true);
      expect(extortion.priority).toBe(TicketPriority.P0);
      expect(extortion.suggestedTopic).toBe(SupportTopic.SAFETY_THREAT_OR_HARASSMENT);

      const violentThreat = SupportDeterministicSafetyPolicy.assess(
        'someone is trying to kill me',
        'someone is trying to kill me',
      );
      expect(violentThreat.isCriticalRisk).toBe(true);
      expect(violentThreat.matchedRuleKey).toBe('IMMINENT_VIOLENT_THREAT');
      expect(violentThreat.priority).toBe(TicketPriority.P0);
      expect(violentThreat.requiresImmediateSupervisorAlert).toBe(true);
      expect(violentThreat.suggestedTopic).toBe(SupportTopic.SAFETY_THREAT_OR_HARASSMENT);
    });

    it('leaves ordinary billing and login issues unflagged', () => {
      const result = SupportDeterministicSafetyPolicy.assess(
        'Payment failed on checkout',
        'My UPI charge succeeded but my subscription is still inactive.',
      );
      expect(result.isCriticalRisk).toBe(false);
      expect(result.priority).toBeNull();
      expect(result.requiresImmediateSupervisorAlert).toBe(false);
    });
  });

  describe('SupportPiiSanitizerPolicy', () => {
    it('redacts emails, phones, tokens, and URL queries while keeping meaningful text sendable', () => {
      const result = SupportPiiSanitizerPolicy.sanitize(
        'Login failed for alex@example.com',
        'Call +91 98765 43210; Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.sig https://merge.app/reset?token=secret123',
      );

      expect(result.safeToSendExternally).toBe(true);
      expect(result.redactionCount).toBeGreaterThanOrEqual(4);
      expect(result.sanitizedSubject).toContain('[REDACTED_EMAIL]');
      expect(result.sanitizedDescription).toContain('[REDACTED_PHONE]');
      expect(result.sanitizedDescription).toContain('[REDACTED_TOKEN]');
      expect(result.sanitizedDescription).toContain('https://merge.app/reset?[REDACTED_QUERY]');
    });

    it('blocks external AI transfer when high-risk KYC/medical markers or only PII are present', () => {
      const sensitive = SupportPiiSanitizerPolicy.sanitize(
        'KYC issue',
        'Here is my Aadhaar number 1234 5678 9012 for verification',
      );
      expect(sensitive.containsHighRiskSensitiveData).toBe(true);
      expect(sensitive.safeToSendExternally).toBe(false);
      expect(sensitive.sanitizedDescription).toContain('[REDACTED_GOV_ID]');

      const piiOnly = SupportPiiSanitizerPolicy.sanitize('alex@example.com', '+91 98765 43210');
      expect(piiOnly.safeToSendExternally).toBe(false);
    });
  });

  describe('SupportPriorityPolicy & SupportTicket deterministic P0', () => {
    it('routes confident safety P0 predictions directly as CLASSIFIED without triage block', () => {
      const outcome = SupportPriorityPolicy.evaluate(
        makePrediction({
          topic: SupportTopic.SAFETY_THREAT_OR_HARASSMENT,
          confidence: 0.92,
          safetyScore: 0.88,
        }),
      );
      expect(outcome.action).toBe(SupportClassificationAction.CLASSIFIED);
      expect(outcome.priority).toBe(TicketPriority.P0);
    });

    it('flags contradictory or low-confidence safety P0 predictions as ESCALATE_P0 for triage', () => {
      const contradictory = SupportPriorityPolicy.evaluate(
        makePrediction({
          topic: SupportTopic.BILLING_PAYMENT_FAILED,
          confidence: 0.9,
          safetyScore: 0.8,
        }),
      );
      expect(contradictory.action).toBe(SupportClassificationAction.ESCALATE_P0);
      expect(contradictory.priority).toBe(TicketPriority.P0);
    });

    it('computes P1, P2, P3, and NEEDS_MANUAL_TRIAGE accurately', () => {
      const lowConfidence = SupportPriorityPolicy.evaluate(
        makePrediction({ topic: SupportTopic.BILLING_CREDITS_MISSING, confidence: 0.45 }),
      );
      expect(lowConfidence.action).toBe(SupportClassificationAction.NEEDS_MANUAL_TRIAGE);

      const urgentBilling = SupportPriorityPolicy.evaluate(
        makePrediction({ topic: SupportTopic.BILLING_PAYMENT_FAILED, urgentScore: 0.85 }),
      );
      expect(urgentBilling.action).toBe(SupportClassificationAction.CLASSIFIED);
      expect(urgentBilling.priority).toBe(TicketPriority.P1);

      const kycReview = SupportPriorityPolicy.evaluate(
        makePrediction({ topic: SupportTopic.KYC_PENDING_REVIEW, urgentScore: 0.2 }),
      );
      expect(kycReview.priority).toBe(TicketPriority.P2);

      const generalInquiry = SupportPriorityPolicy.evaluate(
        makePrediction({ topic: SupportTopic.GENERAL_OTHER_INQUIRY, urgentScore: 0.1, severityScore: 0 }),
      );
      expect(generalInquiry.priority).toBe(TicketPriority.P3);
    });

    it('classifies deterministic safety risks directly onto pool:safety with P0 escalation', () => {
      const ticket = SupportTicket.create({
        ticketCode: 'MRG-TKT-20261209-0001',
        userId: 'user-1',
        requesterEmail: 'user@example.com',
        submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
        idempotencyKey: 'idem-1',
        subject: 'Urgent help',
        description: 'Someone is threatening to kill me',
      });

      ticket.escalateDeterministicSafetyRisk(SupportTopic.SAFETY_THREAT_OR_HARASSMENT, 1);

      expect(ticket.priority).toBe(TicketPriority.P0);
      expect(ticket.isEscalated).toBe(true);
      expect(ticket.classification.status).toBe(ClassificationStatus.CLASSIFIED);
      expect(ticket.classification.routingPool).toBe(SupportRoutingPoolKey.SAFETY);
    });
  });
});
