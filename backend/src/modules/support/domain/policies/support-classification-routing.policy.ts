import { SupportRoutingPoolKey, SupportTopic, TicketCategory } from '../enums/support.enums';

export class SupportClassificationRoutingPolicy {
  public static categoryForTopic(topic: SupportTopic): TicketCategory {
    switch (topic) {
      case SupportTopic.ACCOUNT_LOGIN_LOCKOUT:
      case SupportTopic.ACCOUNT_PASSWORD_RESET:
      case SupportTopic.ACCOUNT_EMAIL_OR_PROFILE:
        return TicketCategory.ACCOUNT_ACCESS;
      case SupportTopic.KYC_SUBMISSION_FAILED:
      case SupportTopic.KYC_PENDING_REVIEW:
      case SupportTopic.KYC_REJECTION_APPEAL:
        return TicketCategory.KYC_VERIFICATION;
      case SupportTopic.BILLING_PAYMENT_FAILED:
      case SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE:
      case SupportTopic.BILLING_CREDITS_MISSING:
      case SupportTopic.BILLING_REFUND_OR_INVOICE:
        return TicketCategory.BILLING_PAYMENTS;
      case SupportTopic.SCENE_PARTNER_SESSION_ISSUE:
      case SupportTopic.SCENE_PARTNER_FEEDBACK_OR_AUDIO:
        return TicketCategory.SCENE_PARTNER;
      case SupportTopic.LUMEN_QUOTA_OR_SCHEDULE:
      case SupportTopic.LUMEN_MATCH_QUALITY:
        return TicketCategory.LUMEN_MATCHMAKING;
      case SupportTopic.SAFETY_BAN_OR_SUSPENSION_APPEAL:
      case SupportTopic.SAFETY_THREAT_OR_HARASSMENT:
      case SupportTopic.SAFETY_ACCOUNT_TAKEOVER:
      case SupportTopic.SAFETY_URGENT_SAFETY:
        return TicketCategory.SAFETY_AND_APPEALS;
      case SupportTopic.GENERAL_APP_BUG:
      case SupportTopic.GENERAL_OTHER_INQUIRY:
        return TicketCategory.GENERAL_TECHNICAL;
    }
  }

  public static poolForCategory(category: TicketCategory): SupportRoutingPoolKey {
    switch (category) {
      case TicketCategory.ACCOUNT_ACCESS:
        return SupportRoutingPoolKey.ACCOUNT;
      case TicketCategory.KYC_VERIFICATION:
        return SupportRoutingPoolKey.KYC;
      case TicketCategory.BILLING_PAYMENTS:
        return SupportRoutingPoolKey.BILLING;
      case TicketCategory.SCENE_PARTNER:
        return SupportRoutingPoolKey.SCENE_PARTNER;
      case TicketCategory.LUMEN_MATCHMAKING:
        return SupportRoutingPoolKey.LUMEN;
      case TicketCategory.SAFETY_AND_APPEALS:
        return SupportRoutingPoolKey.SAFETY;
      case TicketCategory.GENERAL_TECHNICAL:
        return SupportRoutingPoolKey.GENERAL;
    }
  }
}
