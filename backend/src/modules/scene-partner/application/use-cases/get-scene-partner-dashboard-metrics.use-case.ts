import { Inject, Injectable } from '@nestjs/common';
import { SCENE_PARTNER_QUERY_DEFAULTS } from '../../domain/constants/scene-partner.constants';
import { IGetScenePartnerDashboardMetricsUseCase } from '../interfaces/get-scene-partner-dashboard-metrics.use-case.interface';
import {
  GET_ADMIN_SCENARIOS_USE_CASE,
  GET_SCENE_PARTNER_ANALYTICS_USE_CASE,
  IGetAdminScenariosUseCase,
  IGetScenePartnerAnalyticsUseCase,
} from '../interfaces/scene-partner-admin.use-cases.interface';
import { FacadeScenePartnerMetricsDto } from '../interfaces/scene-partner-metrics-facade.interface';
import { ScenePartnerMetricsDtoMapper } from '../mappers/scene-partner-metrics-dto.mapper';

@Injectable()
export class GetScenePartnerDashboardMetricsUseCase implements IGetScenePartnerDashboardMetricsUseCase {
  constructor(
    @Inject(GET_SCENE_PARTNER_ANALYTICS_USE_CASE)
    private readonly _getAnalyticsUseCase: IGetScenePartnerAnalyticsUseCase,
    @Inject(GET_ADMIN_SCENARIOS_USE_CASE)
    private readonly _getAdminScenariosUseCase: IGetAdminScenariosUseCase,
  ) {}

  async execute(): Promise<FacadeScenePartnerMetricsDto> {
    const [analytics, allScenarios, activeScenarios] = await Promise.all([
      this._getAnalyticsUseCase.execute(),
      this._getAdminScenariosUseCase.execute({
        page: SCENE_PARTNER_QUERY_DEFAULTS.COUNT_ONLY_PAGE,
        limit: SCENE_PARTNER_QUERY_DEFAULTS.COUNT_ONLY_LIMIT,
      }),
      this._getAdminScenariosUseCase.execute({
        isActive: true,
        page: SCENE_PARTNER_QUERY_DEFAULTS.COUNT_ONLY_PAGE,
        limit: SCENE_PARTNER_QUERY_DEFAULTS.COUNT_ONLY_LIMIT,
      }),
    ]);

    return ScenePartnerMetricsDtoMapper.toFacadeDto(analytics, allScenarios.total, activeScenarios.total);
  }
}
