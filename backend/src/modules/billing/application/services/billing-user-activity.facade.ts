import { Inject, Injectable } from '@nestjs/common';
import { BillingUserActivityDto } from '../dtos/billing-user-activity.dto';
import { IBillingUserActivityFacade } from '../interfaces/billing-user-activity-facade.interface';
import {
  GET_USER_BILLING_ACTIVITY_USE_CASE,
  IGetUserBillingActivityUseCase,
} from '../interfaces/get-user-billing-activity.use-case.interface';

@Injectable()
export class BillingUserActivityFacade implements IBillingUserActivityFacade {
  constructor(
    @Inject(GET_USER_BILLING_ACTIVITY_USE_CASE)
    private readonly _getUserBillingActivityUseCase: IGetUserBillingActivityUseCase,
  ) {}

  async getUserBillingActivity(userId: string, limit?: number): Promise<BillingUserActivityDto> {
    return this._getUserBillingActivityUseCase.execute(userId, limit);
  }
}
