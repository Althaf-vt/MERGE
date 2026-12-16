import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from './audit-log.decorator';

export type DirectUserModerationAction =
  | AdminAuditAction.USER_SUSPENDED
  | AdminAuditAction.USER_UNSUSPENDED
  | AdminAuditAction.USER_BANNED
  | AdminAuditAction.USER_UNBANNED;

function extractSuspensionDetails(body: unknown): Record<string, unknown> | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return undefined;
  }

  const candidate = body as { duration?: unknown; unit?: unknown };
  const details: { duration?: number; unit?: string } = {};

  if (typeof candidate.duration === 'number' && Number.isFinite(candidate.duration)) {
    details.duration = candidate.duration;
  }

  if (typeof candidate.unit === 'string' && candidate.unit.trim().length > 0) {
    details.unit = candidate.unit.trim();
  }

  return details.duration !== undefined || details.unit !== undefined ? details : undefined;
}

export const AuditUserModeration = (action: DirectUserModerationAction) =>
  AuditLog<undefined>({
    action,
    resourceType: AdminAuditResourceType.MODERATION,
    extractResourceId: (req) => {
      const targetId = req.params?.id;
      return typeof targetId === 'string' && targetId.trim().length > 0 ? targetId.trim() : undefined;
    },
    extractDetails: (req) =>
      action === AdminAuditAction.USER_SUSPENDED ? extractSuspensionDetails(req.body) : undefined,
  });
