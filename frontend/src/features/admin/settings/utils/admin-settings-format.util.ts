import { getErrorMessage } from '../../../../shared/utils/error.util';
import { ADMIN_SETTINGS_TABS } from '../constants/admin-settings.constants';

export const formatSlaDuration = (minutes: number): string => {
    if (!Number.isFinite(minutes) || minutes <= 0) return '—';
    const wholeMinutes = Math.round(minutes);
    if (wholeMinutes < 60) return `${wholeMinutes}m`;

    const hours = Math.floor(wholeMinutes / 60);
    const remainingMinutes = wholeMinutes % 60;
    if (hours < 24) {
        return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }

    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
};

export const isSettingsConflictError = (err: unknown): boolean => {
    if (!err || typeof err !== 'object') return false;
    const record = err as Record<string, unknown>;
    if (record.status === 409) return true;
    const nested = record.error;
    if (nested && typeof nested === 'object' && (nested as Record<string, unknown>).status === 409) {
        return true;
    }
    return false;
};

export const getSettingsErrorMessage = (err: unknown, fallback = 'Failed to update settings.'): string => {
    if (isSettingsConflictError(err)) {
        return 'Settings were modified by another administrator. Reload the latest configuration before saving.';
    }
    return getErrorMessage(err, fallback);
};

export const formatSettingsTimestamp = (iso: string | null): string => {
    if (!iso) return 'Never updated';
    const date = new Date(iso);
    if (isNaN(date.getTime())) return 'Never updated';
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const formatSettingsSectionLabel = (section: string | null | undefined): string => {
    const trimmed = section?.trim();
    if (!trimmed) return 'Not recorded';

    const normalized = trimmed.replace(/[_-]+/g, '').toLowerCase();
    const matchedTab = ADMIN_SETTINGS_TABS.find((tab) => tab.id.toLowerCase() === normalized);
    if (matchedTab) return matchedTab.label;

    return trimmed
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const formatSettingsAdminAttribution = (adminId: string | null | undefined): string => {
    const trimmed = adminId?.trim();
    return trimmed || 'Not recorded';
};

export const formatSettingsSemVer = (version: string | null | undefined): string => {
    const trimmed = version?.trim();
    if (!trimmed) return 'v1.0.0';
    return trimmed.startsWith('v') || trimmed.startsWith('V') ? `v${trimmed.slice(1)}` : `v${trimmed}`;
};
