import { BillingUserActivityDto } from '../dtos/billing-user-activity.dto';

export const BILLING_USER_ACTIVITY_FACADE = 'BILLING_USER_ACTIVITY_FACADE';

export interface IBillingUserActivityFacade {
  getUserBillingActivity(userId: string, limit?: number): Promise<BillingUserActivityDto>;
}
