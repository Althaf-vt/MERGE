import React from 'react';
import { getAdminAuditActionLabel, getAdminAuditResourceLabel } from '../constants/admin-audit-log.constants';
import { ADMIN_AUDIT_ACTION, type AdminAuditLogItemDto } from '../types/admin-audit-log.types';
import { formatAuditTimestamp, resolveAuditActorDisplay } from '../utils/admin-audit-log.utils';
import styles from './admin-audit-log-table.module.css';

interface AdminAuditLogTableProps {
    logs: readonly AdminAuditLogItemDto[];
    onSelectLog: (log: AdminAuditLogItemDto, triggerElement: HTMLButtonElement) => void;
    renderResourceId?: (log: AdminAuditLogItemDto) => React.ReactNode;
}

function renderActorCell(log: AdminAuditLogItemDto): React.ReactNode {
    const actor = resolveAuditActorDisplay(log);
    if (actor.isSystem) {
        return (
            <div>
                <span className={`${styles.badge} ${styles.badgeSystem}`}>{actor.primary}</span>
            </div>
        );
    }

    return (
        <div>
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
        <div>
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

export const AdminAuditLogTable: React.FC<AdminAuditLogTableProps> = ({ logs, onSelectLog, renderResourceId }) => {
    return (
        <div className={styles.card}>
            <div className={styles.tableContainer}>
                <table className={styles.table} aria-label="Admin audit logs">
                    <thead>
                        <tr>
                            <th scope="col" className={styles.th}>
                                Time
                            </th>
                            <th scope="col" className={styles.th}>
                                Actor
                            </th>
                            <th scope="col" className={styles.th}>
                                Action
                            </th>
                            <th scope="col" className={styles.th}>
                                Resource
                            </th>
                            <th scope="col" className={styles.th}>
                                Details
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.map((log, index) => {
                            const actionLabel = getAdminAuditActionLabel(log.action);
                            return (
                                <tr key={log.id || `${log.createdAt}-${index}`} className={styles.tr}>
                                    <td className={styles.td}>{formatAuditTimestamp(log.createdAt)}</td>
                                    <td className={styles.td}>{renderActorCell(log)}</td>
                                    <td className={styles.td}>{renderActionCell(log)}</td>
                                    <td className={styles.td}>
                                        <div className={styles.primaryText}>
                                            {getAdminAuditResourceLabel(log.resourceType)}
                                        </div>
                                        <div className={styles.monoId}>
                                            {renderResourceId ? renderResourceId(log) : log.resourceId || '—'}
                                        </div>
                                    </td>
                                    <td className={styles.td}>
                                        <button
                                            type="button"
                                            className={styles.actionButton}
                                            aria-label={`View details for ${actionLabel}`}
                                            onClick={(event) => onSelectLog(log, event.currentTarget)}
                                        >
                                            View details
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
