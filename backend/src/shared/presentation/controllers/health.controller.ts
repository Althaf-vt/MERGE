import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { GET_HEALTH_USE_CASE, IGetHealthUseCase } from '../../application/interfaces/get-health.use-case.interface';
import { HealthCheckResponse } from '../../application/interfaces/health-check-response.interface';
import { HEALTH_CHECK_STATUS } from '../../domain/constants/health-check.constant';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';

@Controller(API_ENDPOINTS.HEALTH)
export class HealthController {
  constructor(
    @Inject(GET_HEALTH_USE_CASE)
    private readonly _getHealthUseCase: IGetHealthUseCase,
  ) {}

  @Get()
  getHealth(): HealthCheckResponse {
    const response = this._getHealthUseCase.execute();

    if (response.status !== HEALTH_CHECK_STATUS.OK) {
      throw new ServiceUnavailableException(response);
    }

    return response;
  }
}
