import { AdminSystemSettingsResponseDto } from '../../../system-settings/application/dtos/system-settings-response.dto';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from './audit-log.decorator';

const OPTIMISTIC_LOCK_FIELD = 'expectedVersion';

export type AdminSettingsAuditSection =
  'GENERAL' | 'AUTHENTICATION' | 'MONETIZATION' | 'AI_FEATURES' | 'MODERATION' | 'SUPPORT' | 'NOTIFICATIONS';

const extractChangedFieldKeys = (body: unknown): string[] => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return [];
  }

  return Object.entries(body)
    .filter(([key, value]) => key !== OPTIMISTIC_LOCK_FIELD && value !== undefined)
    .map(([key]) => key);
};

export const AuditSettingsUpdate = (section?: AdminSettingsAuditSection) =>
  AuditLog<AdminSystemSettingsResponseDto>({
    action: AdminAuditAction.SETTINGS_UPDATED,
    resourceType: AdminAuditResourceType.SETTINGS,
    extractResourceId: (_req, res) => res.data?.id,
    extractDetails: (req, res) => ({
      section: section ?? res.data?.lastUpdatedSection ?? null,
      version: typeof res.data?.version === 'number' ? res.data.version : null,
      changedFields: extractChangedFieldKeys(req.body),
    }),
  });
