import {
    ADMIN_AUDIT_ACTION_LABELS,
    ADMIN_AUDIT_ACTION_OPTIONS,
    ADMIN_AUDIT_ACTIONS_BY_RESOURCE,
} from '../constants/admin-audit-log.constants';
import {
    ADMIN_AUDIT_RESOURCE_TYPE,
    type AdminAuditAction,
    type AdminAuditFilterOption,
    type AdminAuditResourceType,
    type GetAdminAuditLogsQuery,
} from '../types/admin-audit-log.types';

export interface AuditLogFilterFormState {
    resourceType: string;
    action: string;
    resourceId: string;
    adminId: string;
    startDate: string;
    endDate: string;
}

export const INITIAL_AUDIT_LOG_FILTER_FORM_STATE: AuditLogFilterFormState = {
    resourceType: '',
    action: '',
    resourceId: '',
    adminId: '',
    startDate: '',
    endDate: '',
};

const CALENDAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function getLocalTimezoneLabel(): string {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
    } catch {
        return 'Local time';
    }
}

export function parseLocalCalendarDate(rawDate: string): { year: number; month: number; day: number } | null {
    const trimmed = rawDate.trim();
    const match = CALENDAR_DATE_REGEX.exec(trimmed);
    if (!match) {
        return null;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        return null;
    }

    const check = new Date(year, month - 1, day, 0, 0, 0, 0);
    if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) {
        return null;
    }

    return { year, month, day };
}

export function toLocalDayStartIso(rawDate: string): string | null {
    const parts = parseLocalCalendarDate(rawDate);
    if (!parts) {
        return null;
    }
    return new Date(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0).toISOString();
}

export function toLocalDayEndIso(rawDate: string): string | null {
    const parts = parseLocalCalendarDate(rawDate);
    if (!parts) {
        return null;
    }
    const nextDayStart = new Date(parts.year, parts.month - 1, parts.day + 1, 0, 0, 0, 0);
    return new Date(nextDayStart.getTime() - 1).toISOString();
}

function isKnownResourceType(value: string): value is AdminAuditResourceType {
    return (Object.values(ADMIN_AUDIT_RESOURCE_TYPE) as string[]).includes(value);
}

export function getCompatibleActionOptions(resourceType: string): readonly AdminAuditFilterOption<AdminAuditAction>[] {
    const trimmed = resourceType.trim();
    if (!trimmed) {
        return ADMIN_AUDIT_ACTION_OPTIONS;
    }
    if (!isKnownResourceType(trimmed)) {
        return [];
    }
    return ADMIN_AUDIT_ACTIONS_BY_RESOURCE[trimmed].map((action) => ({
        value: action,
        label: ADMIN_AUDIT_ACTION_LABELS[action],
    }));
}

export function isActionCompatibleWithResource(action: string, resourceType: string): boolean {
    const trimmedAction = action.trim();
    if (!trimmedAction) {
        return true;
    }
    const compatible = getCompatibleActionOptions(resourceType);
    return compatible.some((option) => option.value === trimmedAction);
}

export function buildAuditLogsFilterQuery(form: AuditLogFilterFormState): {
    query?: GetAdminAuditLogsQuery;
    error?: string;
} {
    const trimmedStart = form.startDate.trim();
    const trimmedEnd = form.endDate.trim();

    let startIso: string | undefined;
    if (trimmedStart) {
        const converted = toLocalDayStartIso(trimmedStart);
        if (!converted) {
            return { error: 'Start date must be a valid calendar date.' };
        }
        startIso = converted;
    }

    let endIso: string | undefined;
    if (trimmedEnd) {
        const converted = toLocalDayEndIso(trimmedEnd);
        if (!converted) {
            return { error: 'End date must be a valid calendar date.' };
        }
        endIso = converted;
    }

    if (startIso && endIso && new Date(startIso).getTime() > new Date(endIso).getTime()) {
        return { error: 'Start date must not be after end date.' };
    }

    const query: GetAdminAuditLogsQuery = {};
    const resourceType = form.resourceType.trim();
    const action = form.action.trim();
    const resourceId = form.resourceId.trim();
    const adminId = form.adminId.trim();

    if (resourceType) {
        query.resourceType = resourceType;
    }
    if (action) {
        query.action = action;
    }
    if (resourceId) {
        query.resourceId = resourceId;
    }
    if (adminId) {
        query.adminId = adminId;
    }
    if (startIso) {
        query.startDate = startIso;
    }
    if (endIso) {
        query.endDate = endIso;
    }

    return { query };
}
