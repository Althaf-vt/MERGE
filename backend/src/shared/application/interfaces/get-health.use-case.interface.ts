import { HealthCheckResponse } from './health-check-response.interface';

export const GET_HEALTH_USE_CASE = Symbol('GET_HEALTH_USE_CASE');

export interface IGetHealthUseCase {
  execute(): HealthCheckResponse;
}
