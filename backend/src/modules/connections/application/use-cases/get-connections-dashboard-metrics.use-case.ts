import { Inject, Injectable } from '@nestjs/common';
import { CONNECTION_CONSTANTS } from '../../domain/constants/connection.constants';
import {
  CONNECTION_REPOSITORY,
  ConnectionDashboardDateRangeFilter,
  IConnectionRepository,
} from '../../domain/interfaces/connection-repository.interface';
import {
  IPriorityIntroRepository,
  PRIORITY_INTRO_REPOSITORY,
} from '../../domain/interfaces/priority-intro-repository.interface';
import {
  FacadeConnectionsDashboardMetricsDto,
  FacadeConnectionsDateRangeDto,
} from '../interfaces/connections-metrics-facade.interface';
import { IGetConnectionsDashboardMetricsUseCase } from '../interfaces/get-connections-dashboard-metrics.use-case.interface';
import { ConnectionsMetricsDtoMapper } from '../mappers/connections-metrics-dto.mapper';

@Injectable()
export class GetConnectionsDashboardMetricsUseCase implements IGetConnectionsDashboardMetricsUseCase {
  constructor(
    @Inject(CONNECTION_REPOSITORY)
    private readonly _connectionRepository: IConnectionRepository,
    @Inject(PRIORITY_INTRO_REPOSITORY)
    private readonly _priorityIntroRepository: IPriorityIntroRepository,
  ) {}

  async execute(range?: FacadeConnectionsDateRangeDto): Promise<FacadeConnectionsDashboardMetricsDto> {
    const endDate = range ? new Date(range.endDate.getTime()) : new Date();
    const startDate = range
      ? new Date(range.startDate.getTime())
      : new Date(
          endDate.getTime() - CONNECTION_CONSTANTS.DASHBOARD_METRICS_WINDOW_DAYS * CONNECTION_CONSTANTS.MS_PER_DAY,
        );
    const dateRange: ConnectionDashboardDateRangeFilter = { startDate, endDate };

    const [connectionSnapshot, priorityIntrosSent] = await Promise.all([
      this._connectionRepository.getDashboardMetrics(dateRange),
      this._priorityIntroRepository.countAll(),
    ]);

    return ConnectionsMetricsDtoMapper.toFacadeDto(connectionSnapshot, priorityIntrosSent);
  }
}
