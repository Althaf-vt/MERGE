export const HEALTH_CHECK_SERVICE = Symbol('HEALTH_CHECK_SERVICE');

export interface IHealthCheckService {
  isDatabaseConnected(): boolean;
}
