import { Inject, Injectable } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { IGetUserDashboardMetricsUseCase } from '../interfaces/get-user-dashboard-metrics.use-case.interface';
import { FacadeUserDashboardMetricsDto } from '../interfaces/user-management-facade.interface';

@Injectable()
export class GetUserDashboardMetricsUseCase implements IGetUserDashboardMetricsUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
  ) {}

  async execute(): Promise<FacadeUserDashboardMetricsDto> {
    return this._userRepository.getDashboardMetrics();
  }
}
