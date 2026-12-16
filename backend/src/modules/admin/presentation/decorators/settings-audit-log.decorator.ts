import { AdminSystemSettingsResponseDto } from '../../../system-settings/application/dtos/system-settings-response.dto';
import { ADMIN_SETTINGS_AUDIT_FIELDS, AdminSettingsAuditSection } from '../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from './audit-log.decorator';

const extractChangedFieldKeys = (body: unknown): string[] => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return [];
  }

  return Object.entries(body)
    .filter(([key, value]) => key !== ADMIN_SETTINGS_AUDIT_FIELDS.OPTIMISTIC_LOCK_FIELD && value !== undefined)
    .map(([key]) => key);
};

export const AuditSettingsUpdate = (section?: AdminSettingsAuditSection) =>
  AuditLog<AdminSystemSettingsResponseDto>({
    action: AdminAuditAction.SETTINGS_UPDATED,
    resourceType: AdminAuditResourceType.SETTINGS,
    extractResourceId: (_req, res) => res.data?.id,
    extractDetails: (req, res) => ({
      section: section ?? res.data?.lastUpdatedSection ?? null,
      revision: typeof res.data?.revision === 'number' ? res.data.revision : null,
      version: typeof res.data?.version === 'string' ? res.data.version : null,
      changedFields: extractChangedFieldKeys(req.body),
    }),
  });
