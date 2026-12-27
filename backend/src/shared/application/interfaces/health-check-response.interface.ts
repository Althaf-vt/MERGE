export interface HealthCheckResponse {
  readonly status: string;
  readonly database: string;
  readonly timestamp: string;
}
