import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';

export const GLOBAL_API_PREFIX = '/api/v1';

export const MAINTENANCE_BYPASS_PATH_PREFIXES: readonly string[] = [
  `${GLOBAL_API_PREFIX}/admin`,
  `${GLOBAL_API_PREFIX}/health`,
  `${GLOBAL_API_PREFIX}/${API_ENDPOINTS.SETTINGS.BASE}/${API_ENDPOINTS.SETTINGS.PUBLIC}`,
  `${GLOBAL_API_PREFIX}/support/appeals`,
] as const;
