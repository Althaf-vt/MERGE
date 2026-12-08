import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';

const API_BASE_PATH = `/${API_ENDPOINTS.GLOBAL_PREFIX}`;

export const MAINTENANCE_BYPASS_PATH_PREFIXES: readonly string[] = [
  `${API_BASE_PATH}/admin`,
  `${API_BASE_PATH}/health`,
  `${API_BASE_PATH}/${API_ENDPOINTS.SETTINGS.BASE}/${API_ENDPOINTS.SETTINGS.PUBLIC}`,
  `${API_BASE_PATH}/${API_ENDPOINTS.AUTH.BASE}/${API_ENDPOINTS.AUTH.REFRESH}`,
  `${API_BASE_PATH}/${API_ENDPOINTS.AUTH.BASE}/${API_ENDPOINTS.AUTH.LOGOUT}`,
  `${API_BASE_PATH}/support/appeals`,
] as const;
