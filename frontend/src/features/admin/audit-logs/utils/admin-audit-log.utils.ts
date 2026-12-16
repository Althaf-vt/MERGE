import type { AdminAuditLogItemDto } from '../types/admin-audit-log.types';

export interface AuditActorDisplay {
    isSystem: boolean;
    primary: string;
    secondary: string | null;
}

export function formatAuditTimestamp(raw: string, includeSeconds = false): string {
    if (!raw) {
        return includeSeconds ? 'Missing timestamp' : 'Missing date';
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        return includeSeconds ? `Invalid timestamp (${raw})` : 'Invalid date';
    }
    return parsed.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        ...(includeSeconds ? { second: '2-digit' } : {}),
    });
}

function formatScalarDetailValue(value: unknown): string {
    if (value === null) {
        return 'None';
    }
    if (value === undefined) {
        return '—';
    }
    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }
    if (typeof value === 'number') {
        return Number.isFinite(value) ? String(value) : 'Invalid number';
    }
    if (typeof value === 'string') {
        return value.length > 0 ? value : '(empty)';
    }
    return '[Structured value omitted]';
}

export function formatAuditDetailValue(value: unknown): string {
    if (Array.isArray(value)) {
        if (value.length === 0) {
            return '(empty list)';
        }
        return value.map((item) => formatScalarDetailValue(item)).join(', ');
    }
    return formatScalarDetailValue(value);
}

export function resolveAuditActorDisplay(log: AdminAuditLogItemDto): AuditActorDisplay {
    if (log.adminId === 'SYSTEM') {
        return {
            isSystem: true,
            primary: 'System',
            secondary: null,
        };
    }

    const trimmedName = log.adminName?.trim() || '';
    const trimmedEmail = log.adminEmail?.trim() || '';
    const trimmedId = log.adminId?.trim() || '';

    const primary = trimmedName || trimmedEmail || trimmedId || 'Unknown actor';
    const secondary =
        trimmedName && trimmedEmail ? trimmedEmail : trimmedId && primary !== trimmedId ? trimmedId : null;

    return {
        isSystem: false,
        primary,
        secondary,
    };
}
