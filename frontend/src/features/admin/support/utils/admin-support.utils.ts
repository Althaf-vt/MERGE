import type { AdminSupportTicketDetailDto, SupportTicketSlaDto } from '../types/admin-support.types';

export const formatSupportDateTime = (iso: string | null | undefined): string => {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const formatDurationMs = (ms: number | null | undefined): string => {
    if (ms === null || ms === undefined || ms < 0) return '—';
    const totalMinutes = Math.round(ms / 60_000);
    if (totalMinutes < 60) return `${totalMinutes}m`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours < 24) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
};

export const formatAttachmentBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const getSlaStatusLabel = (sla: SupportTicketSlaDto): { label: string; isUrgent: boolean } => {
    if (sla.slaBreached) {
        return { label: 'SLA Breached', isUrgent: true };
    }
    const targetIso = sla.firstRespondedAt ? sla.resolutionDueAt : sla.firstResponseDueAt;
    const diffMs = new Date(targetIso).getTime() - Date.now();
    if (Number.isNaN(diffMs)) return { label: '—', isUrgent: false };
    if (diffMs <= 0) {
        return { label: 'Due Now', isUrgent: true };
    }
    const prefix = sla.firstRespondedAt ? 'Resolve in ' : 'First reply in ';
    return { label: `${prefix}${formatDurationMs(diffMs)}`, isUrgent: diffMs <= 30 * 60_000 };
};

export const isTicketTerminal = (status: AdminSupportTicketDetailDto['status']): boolean =>
    status === 'RESOLVED' || status === 'CLOSED';
