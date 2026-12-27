import { ServiceUnavailableException } from '@nestjs/common';
import { IGetHealthUseCase } from '../../../application/interfaces/get-health.use-case.interface';
import { HEALTH_CHECK_STATUS } from '../../../domain/constants/health-check.constant';
import { HealthController } from '../health.controller';

describe('HealthController', () => {
  it('returns 200 response when use case reports ok', () => {
    const mockUseCase: IGetHealthUseCase = {
      execute: () => ({
        status: HEALTH_CHECK_STATUS.OK,
        database: HEALTH_CHECK_STATUS.DATABASE_UP,
        timestamp: '2026-12-27T00:00:00.000Z',
      }),
    };

    const controller = new HealthController(mockUseCase);
    const result = controller.getHealth();

    expect(result).toEqual({
      status: HEALTH_CHECK_STATUS.OK,
      database: HEALTH_CHECK_STATUS.DATABASE_UP,
      timestamp: '2026-12-27T00:00:00.000Z',
    });
  });

  it('throws ServiceUnavailableException when use case reports degraded', () => {
    const mockUseCase: IGetHealthUseCase = {
      execute: () => ({
        status: HEALTH_CHECK_STATUS.DEGRADED,
        database: HEALTH_CHECK_STATUS.DATABASE_DOWN,
        timestamp: '2026-12-27T00:00:00.000Z',
      }),
    };

    const controller = new HealthController(mockUseCase);

    let caughtError: ServiceUnavailableException | undefined;
    try {
      controller.getHealth();
    } catch (error: unknown) {
      caughtError = error as ServiceUnavailableException;
    }

    expect(caughtError).toBeInstanceOf(ServiceUnavailableException);
    expect(caughtError?.getResponse()).toEqual({
      status: HEALTH_CHECK_STATUS.DEGRADED,
      database: HEALTH_CHECK_STATUS.DATABASE_DOWN,
      timestamp: '2026-12-27T00:00:00.000Z',
    });
  });
});
