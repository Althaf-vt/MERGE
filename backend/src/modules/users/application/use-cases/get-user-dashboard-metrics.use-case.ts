import { Inject, Injectable } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { IGetUserDashboardMetricsUseCase } from '../interfaces/get-user-dashboard-metrics.use-case.interface';
import {
  FacadeUserDashboardDateRangeDto,
  FacadeUserDashboardMetricsDto,
} from '../interfaces/user-management-facade.interface';
import { UserDashboardMetricsDtoMapper } from '../mappers/user-dashboard-metrics-dto.mapper';

@Injectable()
export class GetUserDashboardMetricsUseCase implements IGetUserDashboardMetricsUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
  ) {}

  async execute(range?: FacadeUserDashboardDateRangeDto): Promise<FacadeUserDashboardMetricsDto> {
    const snapshot = await this._userRepository.getDashboardMetrics(range);
    return UserDashboardMetricsDtoMapper.toFacadeDto(snapshot);
  }
}
