import { BillingUserActivityDto } from '../dtos/billing-user-activity.dto';

export const GET_USER_BILLING_ACTIVITY_USE_CASE = 'GET_USER_BILLING_ACTIVITY_USE_CASE';

export interface IGetUserBillingActivityUseCase {
  execute(userId: string, limit?: number): Promise<BillingUserActivityDto>;
}
