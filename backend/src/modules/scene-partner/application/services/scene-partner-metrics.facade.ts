import { Inject, Injectable } from '@nestjs/common';
import {
  GET_SCENE_PARTNER_DASHBOARD_METRICS_USE_CASE,
  IGetScenePartnerDashboardMetricsUseCase,
} from '../interfaces/get-scene-partner-dashboard-metrics.use-case.interface';
import {
  FacadeScenePartnerMetricsDto,
  IScenePartnerMetricsFacade,
} from '../interfaces/scene-partner-metrics-facade.interface';

@Injectable()
export class ScenePartnerMetricsFacade implements IScenePartnerMetricsFacade {
  constructor(
    @Inject(GET_SCENE_PARTNER_DASHBOARD_METRICS_USE_CASE)
    private readonly _getDashboardMetricsUseCase: IGetScenePartnerDashboardMetricsUseCase,
  ) {}

  getDashboardMetrics(): Promise<FacadeScenePartnerMetricsDto> {
    return this._getDashboardMetricsUseCase.execute();
  }
}
