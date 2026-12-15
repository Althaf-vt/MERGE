import { ADMIN_AUDIT_DETAILS_LIMITS } from '../../domain/constants/admin-audit.constants';
import { AdminAuditAction } from '../../domain/enums/admin-audit.enums';

type DetailFieldKind = 'string' | 'number' | 'boolean' | 'stringArray';
type AuditDetailValue = string | number | boolean | string[] | null;

interface AllowlistedFieldSpec {
  readonly key: string;
  readonly kind: DetailFieldKind;
  readonly nullable?: boolean;
}

const SCENARIO_FIELDS: ReadonlyArray<AllowlistedFieldSpec> = [
  { key: 'title', kind: 'string' },
  { key: 'category', kind: 'string' },
  { key: 'isActive', kind: 'boolean' },
  { key: 'updatedFields', kind: 'stringArray' },
];

const SUPPORT_ASSIGNMENT_FIELDS: ReadonlyArray<AllowlistedFieldSpec> = [
  { key: 'assigneeId', kind: 'string' },
  { key: 'previousAssigneeId', kind: 'string', nullable: true },
  { key: 'capacityOverridden', kind: 'boolean' },
];

const SUPPORT_LIFECYCLE_OUTCOME_FIELDS: ReadonlyArray<AllowlistedFieldSpec> = [
  { key: 'status', kind: 'string' },
  { key: 'outcome', kind: 'string' },
];

const REPORT_CLAIM_FIELDS: ReadonlyArray<AllowlistedFieldSpec> = [
  { key: 'previousClaimedByAdminId', kind: 'string', nullable: true },
  { key: 'outcome', kind: 'string' },
];

const SENTINEL_MODERATION_FIELDS: ReadonlyArray<AllowlistedFieldSpec> = [
  { key: 'outcome', kind: 'string' },
  { key: 'action', kind: 'string' },
  { key: 'decision', kind: 'string' },
];

const ACTION_DETAIL_ALLOWLISTS: ReadonlyMap<AdminAuditAction, ReadonlyArray<AllowlistedFieldSpec>> = new Map<
  AdminAuditAction,
  ReadonlyArray<AllowlistedFieldSpec>
>([
  [AdminAuditAction.SCENARIO_CREATED, SCENARIO_FIELDS],
  [AdminAuditAction.SCENARIO_UPDATED, SCENARIO_FIELDS],
  [AdminAuditAction.STATUS_ACTIVATED, SCENARIO_FIELDS],
  [AdminAuditAction.STATUS_DEACTIVATED, SCENARIO_FIELDS],

  [
    AdminAuditAction.USER_SUSPENDED,
    [
      { key: 'duration', kind: 'number' },
      { key: 'durationUnit', kind: 'string' },
      { key: 'unit', kind: 'string' },
      { key: 'suspendedUntil', kind: 'string' },
    ],
  ],
  [
    AdminAuditAction.USER_UNSUSPENDED,
    [
      { key: 'previousStatus', kind: 'string' },
      { key: 'status', kind: 'string' },
    ],
  ],
  [
    AdminAuditAction.USER_BANNED,
    [
      { key: 'previousStatus', kind: 'string' },
      { key: 'status', kind: 'string' },
    ],
  ],
  [
    AdminAuditAction.USER_UNBANNED,
    [
      { key: 'previousStatus', kind: 'string' },
      { key: 'status', kind: 'string' },
    ],
  ],

  [
    AdminAuditAction.PHOTO_APPROVED,
    [
      { key: 'status', kind: 'string' },
      { key: 'reasonCode', kind: 'string' },
    ],
  ],
  [
    AdminAuditAction.PHOTO_REJECTED,
    [
      { key: 'status', kind: 'string' },
      { key: 'reasonCode', kind: 'string' },
    ],
  ],

  [
    AdminAuditAction.ADMIN_ROLE_UPDATED,
    [
      { key: 'role', kind: 'string' },
      { key: 'previousRole', kind: 'string' },
      { key: 'permissions', kind: 'stringArray' },
    ],
  ],
  [AdminAuditAction.ADMIN_CREATED, [{ key: 'role', kind: 'string' }]],
  [
    AdminAuditAction.ADMIN_PROFILE_UPDATED,
    [
      { key: 'fullName', kind: 'string' },
      { key: 'photoUpdated', kind: 'boolean' },
      { key: 'photoRemoved', kind: 'boolean' },
    ],
  ],
  [AdminAuditAction.ADMIN_PASSWORD_CHANGED, [{ key: 'selfServicePasswordChange', kind: 'boolean' }]],
  [AdminAuditAction.ADMIN_SESSION_REVOKED, [{ key: 'scope', kind: 'string' }]],
  [AdminAuditAction.ADMIN_SUPPORT_AVAILABILITY_UPDATED, [{ key: 'isAvailableForSupport', kind: 'boolean' }]],
  [
    AdminAuditAction.SETTINGS_UPDATED,
    [
      { key: 'section', kind: 'string', nullable: true },
      { key: 'version', kind: 'number' },
      { key: 'changedFields', kind: 'stringArray' },
      { key: 'updatedFields', kind: 'stringArray' },
    ],
  ],

  [AdminAuditAction.SUPPORT_TICKET_CREATED, [{ key: 'channel', kind: 'string' }]],
  [AdminAuditAction.SUPPORT_TICKET_ASSIGNED, SUPPORT_ASSIGNMENT_FIELDS],
  [AdminAuditAction.SUPPORT_TICKET_REASSIGNED, SUPPORT_ASSIGNMENT_FIELDS],
  [AdminAuditAction.SUPPORT_CAPACITY_OVERRIDDEN, SUPPORT_ASSIGNMENT_FIELDS],
  [
    AdminAuditAction.SUPPORT_TICKET_TRIAGED,
    [
      { key: 'topic', kind: 'string' },
      { key: 'priority', kind: 'string' },
    ],
  ],
  [
    AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED,
    [
      { key: 'visibility', kind: 'string' },
      { key: 'isInternal', kind: 'boolean' },
    ],
  ],
  [
    AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED,
    [
      { key: 'status', kind: 'string' },
      { key: 'previousStatus', kind: 'string' },
      { key: 'outcome', kind: 'string' },
    ],
  ],
  [AdminAuditAction.SUPPORT_TICKET_RESOLVED, SUPPORT_LIFECYCLE_OUTCOME_FIELDS],
  [AdminAuditAction.SUPPORT_TICKET_RELEASED, SUPPORT_LIFECYCLE_OUTCOME_FIELDS],
  [
    AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
    [
      { key: 'ticketId', kind: 'string' },
      { key: 'replayedAction', kind: 'string' },
      { key: 'deduplicated', kind: 'boolean' },
    ],
  ],

  [AdminAuditAction.REPORT_CLAIMED, REPORT_CLAIM_FIELDS],
  [AdminAuditAction.REPORT_RELEASED, REPORT_CLAIM_FIELDS],
  [AdminAuditAction.REPORT_TAKEN_OVER, REPORT_CLAIM_FIELDS],
  [
    AdminAuditAction.REPORT_DISMISSED,
    [
      { key: 'decision', kind: 'string' },
      { key: 'bulkClosedReportIds', kind: 'stringArray' },
      { key: 'bulkClosedCount', kind: 'number' },
    ],
  ],
  [
    AdminAuditAction.REPORT_SANCTIONED,
    [
      { key: 'decision', kind: 'string' },
      { key: 'sanction', kind: 'string' },
      { key: 'bulkClosedReportIds', kind: 'stringArray' },
      { key: 'bulkClosedCount', kind: 'number' },
    ],
  ],
  [
    AdminAuditAction.REPORT_SANCTION_FAILED,
    [
      { key: 'sanction', kind: 'string' },
      { key: 'enforcementOutcome', kind: 'string' },
      { key: 'bulkClosedReportIds', kind: 'stringArray' },
      { key: 'bulkClosedCount', kind: 'number' },
    ],
  ],

  [
    AdminAuditAction.LUMEN_MANUAL_TRIGGERED,
    [
      { key: 'triggered', kind: 'boolean' },
      { key: 'reasonCode', kind: 'string' },
      { key: 'recommendationId', kind: 'string', nullable: true },
    ],
  ],

  [AdminAuditAction.MODERATION_RELEASED, SENTINEL_MODERATION_FIELDS],
  [AdminAuditAction.MODERATION_ACTION_TAKEN, SENTINEL_MODERATION_FIELDS],
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeString(value: string): string {
  let cleaned = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const isAllowedControl =
      code === ADMIN_AUDIT_DETAILS_LIMITS.TAB_CHAR_CODE ||
      code === ADMIN_AUDIT_DETAILS_LIMITS.LF_CHAR_CODE ||
      code === ADMIN_AUDIT_DETAILS_LIMITS.CR_CHAR_CODE;
    const isPrintable =
      code >= ADMIN_AUDIT_DETAILS_LIMITS.MIN_PRINTABLE_CHAR_CODE && code !== ADMIN_AUDIT_DETAILS_LIMITS.DEL_CHAR_CODE;
    if (isPrintable || isAllowedControl) {
      cleaned += value[i];
    }
  }
  return cleaned.slice(0, ADMIN_AUDIT_DETAILS_LIMITS.MAX_STRING_LENGTH);
}

function sanitizeFieldValue(rawValue: unknown, spec: AllowlistedFieldSpec): AuditDetailValue | undefined {
  if (rawValue === null) {
    return spec.nullable ? null : undefined;
  }
  if (rawValue === undefined) {
    return undefined;
  }

  switch (spec.kind) {
    case 'string':
      return typeof rawValue === 'string' ? sanitizeString(rawValue) : undefined;
    case 'number':
      return typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : undefined;
    case 'boolean':
      return typeof rawValue === 'boolean' ? rawValue : undefined;
    case 'stringArray': {
      if (!Array.isArray(rawValue)) {
        return undefined;
      }
      const bounded = rawValue
        .filter((item): item is string => typeof item === 'string')
        .slice(0, ADMIN_AUDIT_DETAILS_LIMITS.MAX_ARRAY_LENGTH)
        .map((item) => sanitizeString(item));
      return bounded;
    }
    default:
      return undefined;
  }
}

export class AdminAuditDetailsMapper {
  public static sanitize(action: AdminAuditAction, rawDetails?: unknown): Record<string, unknown> | null {
    if (!isPlainRecord(rawDetails)) {
      return null;
    }

    const allowlist = ACTION_DETAIL_ALLOWLISTS.get(action);
    if (!allowlist || allowlist.length === 0) {
      return null;
    }

    const rawEntries = new Map<string, unknown>(Object.entries(rawDetails));
    const sanitizedEntries: Array<[string, AuditDetailValue]> = [];

    for (const spec of allowlist) {
      if (!rawEntries.has(spec.key)) {
        continue;
      }
      const sanitizedValue = sanitizeFieldValue(rawEntries.get(spec.key), spec);
      if (sanitizedValue !== undefined) {
        sanitizedEntries.push([spec.key, sanitizedValue]);
      }
    }

    if (sanitizedEntries.length === 0) {
      return null;
    }

    return Object.fromEntries(sanitizedEntries);
  }
}
