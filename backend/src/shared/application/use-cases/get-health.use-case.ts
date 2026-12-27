import { Inject, Injectable } from '@nestjs/common';
import { HEALTH_CHECK_SERVICE, IHealthCheckService } from '../../domain/interfaces/health-check.interface';
import { IGetHealthUseCase } from '../interfaces/get-health.use-case.interface';
import { HealthCheckResponse } from '../interfaces/health-check-response.interface';
import { HealthCheckMapper } from '../mappers/health-check.mapper';

@Injectable()
export class GetHealthUseCase implements IGetHealthUseCase {
  constructor(
    @Inject(HEALTH_CHECK_SERVICE)
    private readonly _healthCheckService: IHealthCheckService,
  ) {}

  execute(): HealthCheckResponse {
    const isHealthy = this._healthCheckService.isDatabaseConnected();
    return HealthCheckMapper.toResponse(isHealthy, new Date().toISOString());
  }
}
