import { FacadeAdminModerationQueuesDto } from './admin-facade.interface';

export const GET_MODERATION_QUEUE_METRICS_USE_CASE = 'GET_MODERATION_QUEUE_METRICS_USE_CASE';

export interface IGetModerationQueueMetricsUseCase {
  execute(): Promise<FacadeAdminModerationQueuesDto>;
}
