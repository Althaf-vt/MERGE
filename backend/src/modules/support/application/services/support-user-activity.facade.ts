import { Inject, Injectable } from '@nestjs/common';
import {
  GET_USER_SUPPORT_ACTIVITY_USE_CASE,
  IGetUserSupportActivityUseCase,
} from '../interfaces/get-user-support-activity.use-case.interface';
import {
  ISupportUserActivityFacade,
  SupportUserActivityTicketDto,
} from '../interfaces/support-user-activity-facade.interface';

@Injectable()
export class SupportUserActivityFacade implements ISupportUserActivityFacade {
  constructor(
    @Inject(GET_USER_SUPPORT_ACTIVITY_USE_CASE)
    private readonly _getUserSupportActivityUseCase: IGetUserSupportActivityUseCase,
  ) {}

  async getUserSupportTicketHistory(userId: string, limit?: number): Promise<SupportUserActivityTicketDto[]> {
    return this._getUserSupportActivityUseCase.execute(userId, limit);
  }
}
