import {
  CONFIG_ERROR_MESSAGES,
  ENV_STARTUP_KEYS,
  REQUIRED_PRODUCTION_ENV_GROUPS,
} from '../constants/config-errors.constant';
import { EnvSource, RequiredEnvGroup } from './interfaces/env-startup-validator.types';

function hasNonEmptyEnvValue(envMap: ReadonlyMap<string, string | undefined>, key: string): boolean {
  const raw = envMap.get(key);
  return typeof raw === 'string' && raw.trim().length > 0;
}

function isEnvGroupSatisfied(envMap: ReadonlyMap<string, string | undefined>, group: RequiredEnvGroup): boolean {
  return group.keys.some((key) => hasNonEmptyEnvValue(envMap, key));
}


// Validates that all critical environment variables are present before booting
// the NestJS application in production mode. Never logs or throws secret values.
export function validateRequiredProductionEnv(env: EnvSource = process.env): void {
  const envMap = new Map<string, string | undefined>(Object.entries(env));
  const nodeEnv = envMap.get(ENV_STARTUP_KEYS.NODE_ENV)?.trim();

  if (nodeEnv !== ENV_STARTUP_KEYS.PRODUCTION_ENV_NAME) {
    return;
  }

  const missingLabels = REQUIRED_PRODUCTION_ENV_GROUPS.filter((group) => !isEnvGroupSatisfied(envMap, group)).map(
    (group) => group.label,
  );

  if (missingLabels.length > 0) {
    throw new Error(`${CONFIG_ERROR_MESSAGES.PRODUCTION_ENV_MISSING_PREFIX}${missingLabels.join(', ')}`);
  }
}
