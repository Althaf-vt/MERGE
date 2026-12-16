import React from 'react';
import { AdminTable } from '../../../../shared/admin/components/admin-table.component';
import type { AdminTableColumn } from '../../../../shared/admin/types/admin-ui.types';
import listStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import { getAdminAuditActionLabel, getAdminAuditResourceLabel } from '../constants/admin-audit-log.constants';
import { ADMIN_AUDIT_ACTION, type AdminAuditLogItemDto } from '../types/admin-audit-log.types';
import { formatAuditTimestamp, resolveAuditActorDisplay } from '../utils/admin-audit-log.utils';
import styles from './admin-audit-log-table.module.css';

interface AdminAuditLogTableProps {
    logs: readonly AdminAuditLogItemDto[];
    isLoading: boolean;
    isFetching: boolean;
    emptyMessage: string;
    onSelectLog: (log: AdminAuditLogItemDto, triggerElement: HTMLButtonElement) => void;
    renderResourceId?: (log: AdminAuditLogItemDto) => React.ReactNode;
}

function renderActorCell(log: AdminAuditLogItemDto): React.ReactNode {
    const actor = resolveAuditActorDisplay(log);
    if (actor.isSystem) {
        return <span className={`${styles.badge} ${styles.badgeSystem}`}>{actor.primary}</span>;
    }

    return (
        <div className={styles.cellStack}>
            <div className={styles.primaryText}>{actor.primary}</div>
            {actor.secondary && <div className={styles.secondaryText}>{actor.secondary}</div>}
        </div>
    );
}

function renderActionCell(log: AdminAuditLogItemDto): React.ReactNode {
    const label = getAdminAuditActionLabel(log.action);
    const isLumen = log.action === ADMIN_AUDIT_ACTION.LUMEN_MANUAL_TRIGGERED;
    const triggeredValue = isLumen ? log.details?.triggered : undefined;

    return (
        <div className={styles.cellStack}>
            <div className={styles.primaryText}>{label}</div>
            {isLumen && triggeredValue === false && (
                <span className={`${styles.badge} ${styles.badgeSkipped}`}>Skipped attempt</span>
            )}
            {isLumen && triggeredValue === true && (
                <span className={`${styles.badge} ${styles.badgeGenerated}`}>Generated</span>
            )}
        </div>
    );
}

export const AdminAuditLogTable: React.FC<AdminAuditLogTableProps> = ({
    logs,
    isLoading,
    isFetching,
    emptyMessage,
    onSelectLog,
    renderResourceId,
}) => {
    const columns: AdminTableColumn<AdminAuditLogItemDto>[] = [
        {
            id: 'time',
            header: 'Time',
            render: (log) => <span className={styles.timestamp}>{formatAuditTimestamp(log.createdAt)}</span>,
        },
        {
            id: 'actor',
            header: 'Actor',
            render: renderActorCell,
        },
        {
            id: 'action',
            header: 'Action',
            render: renderActionCell,
        },
        {
            id: 'resource',
            header: 'Resource',
            render: (log) => (
                <div className={styles.cellStack}>
                    <span className={styles.primaryText}>{getAdminAuditResourceLabel(log.resourceType)}</span>
                    <div className={styles.secondaryText}>
                        {renderResourceId ? renderResourceId(log) : log.resourceId || '—'}
                    </div>
                </div>
            ),
        },
        {
            id: 'details',
            header: 'Details',
            render: (log) => (
                <button
                    type="button"
                    className={`${listStyles.actionButton} ${styles.viewButton}`}
                    aria-label={`View details for ${getAdminAuditActionLabel(log.action)}`}
                    onClick={(event) => onSelectLog(log, event.currentTarget)}
                >
                    View details
                </button>
            ),
        },
    ];

    return (
        <AdminTable
            columns={columns}
            data={logs}
            keyExtractor={(log, index) => log.id || `${log.createdAt}-${index}`}
            ariaLabel="Admin audit logs"
            tableClassName={styles.table}
            isLoading={isLoading}
            isFetching={isFetching}
            loadingMessage="LOADING AUDIT LOGS..."
            emptyMessage={emptyMessage}
        />
    );
};
