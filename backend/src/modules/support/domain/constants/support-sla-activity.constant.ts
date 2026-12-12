import { SupportActivityType } from '../enums/support.enums';

export const SUPPORT_SLA_ACTIVITIES = {
  FIRST_RESPONSE_BREACHED: {
    activityType: SupportActivityType.SLA_BREACHED,
    summary: 'Support ticket first-response SLA breached.',
    metadata: { firstResponseBreached: true },
  },
  RESOLUTION_BREACHED: {
    activityType: SupportActivityType.SLA_BREACHED,
    summary: 'Support ticket resolution SLA breached.',
    metadata: { resolutionBreached: true },
  },
  PRIORITY_AGED: {
    activityType: SupportActivityType.PRIORITY_AGED,
    summary: 'Support ticket priority aged.',
  },
} as const;
