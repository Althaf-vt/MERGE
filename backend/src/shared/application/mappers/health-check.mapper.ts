import { HEALTH_CHECK_STATUS } from '../../domain/constants/health-check.constant';
import { HealthCheckResponse } from '../interfaces/health-check-response.interface';

export class HealthCheckMapper {
  static toResponse(isHealthy: boolean, timestamp: string): HealthCheckResponse {
    return {
      status: isHealthy ? HEALTH_CHECK_STATUS.OK : HEALTH_CHECK_STATUS.DEGRADED,
      database: isHealthy ? HEALTH_CHECK_STATUS.DATABASE_UP : HEALTH_CHECK_STATUS.DATABASE_DOWN,
      timestamp,
    };
  }
}
