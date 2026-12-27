import { HEALTH_CHECK_STATUS } from '../../../domain/constants/health-check.constant';
import { IHealthCheckService } from '../../../domain/interfaces/health-check.interface';
import { GetHealthUseCase } from '../get-health.use-case';

describe('GetHealthUseCase', () => {
  it('returns healthy response when database is connected', () => {
    const mockHealthService: IHealthCheckService = {
      isDatabaseConnected: () => true,
    };

    const useCase = new GetHealthUseCase(mockHealthService);
    const result = useCase.execute();

    expect(result.status).toBe(HEALTH_CHECK_STATUS.OK);
    expect(result.database).toBe(HEALTH_CHECK_STATUS.DATABASE_UP);
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });

  it('returns degraded response when database is disconnected', () => {
    const mockHealthService: IHealthCheckService = {
      isDatabaseConnected: () => false,
    };

    const useCase = new GetHealthUseCase(mockHealthService);
    const result = useCase.execute();

    expect(result.status).toBe(HEALTH_CHECK_STATUS.DEGRADED);
    expect(result.database).toBe(HEALTH_CHECK_STATUS.DATABASE_DOWN);
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });
});
