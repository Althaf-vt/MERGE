import { FacadeAdminDateRangeDto, FacadeAdminModerationQueuesDto } from './admin-metrics-facade.interface';

export const GET_MODERATION_QUEUE_METRICS_USE_CASE = 'GET_MODERATION_QUEUE_METRICS_USE_CASE';

export interface IGetModerationQueueMetricsUseCase {
  execute(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminModerationQueuesDto>;
}
