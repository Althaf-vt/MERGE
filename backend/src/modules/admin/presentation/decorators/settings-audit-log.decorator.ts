import { AdminSystemSettingsResponseDto } from '../../../system-settings/application/dtos/system-settings-response.dto';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from './audit-log.decorator';

const OPTIMISTIC_LOCK_FIELD = 'expectedVersion';

const extractChangedFieldKeys = (body: unknown): string[] => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return [];
  }

  return Object.keys(body).filter((key) => key !== OPTIMISTIC_LOCK_FIELD);
};

export const AuditSettingsUpdate = () =>
  AuditLog<AdminSystemSettingsResponseDto>({
    action: AdminAuditAction.SETTINGS_UPDATED,
    resourceType: AdminAuditResourceType.SETTINGS,
    extractResourceId: (_req, res) => res.data?.id,
    extractDetails: (req, res) => ({
      section: res.data?.lastUpdatedSection ?? null,
      version: res.data?.version,
      changedFields: extractChangedFieldKeys(req.body),
    }),
  });
