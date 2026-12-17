import { Inject, Injectable } from '@nestjs/common';
import {
  AdminUserActivitySnapshotDto,
  IAdminUserActivityFacade,
} from '../interfaces/admin-user-activity-facade.interface';
import {
  GET_ADMIN_USER_ACTIVITY_USE_CASE,
  IGetAdminUserActivityUseCase,
} from '../interfaces/get-admin-user-activity.use-case.interface';

@Injectable()
export class AdminUserActivityFacade implements IAdminUserActivityFacade {
  constructor(
    @Inject(GET_ADMIN_USER_ACTIVITY_USE_CASE)
    private readonly _getAdminUserActivityUseCase: IGetAdminUserActivityUseCase,
  ) {}

  async getUserActivityHistory(userId: string, limit?: number): Promise<AdminUserActivitySnapshotDto> {
    return this._getAdminUserActivityUseCase.execute(userId, limit);
  }
}
