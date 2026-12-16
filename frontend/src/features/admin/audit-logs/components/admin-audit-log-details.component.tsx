import React, { useState } from 'react';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import { getAdminAuditActionLabel, getAdminAuditResourceLabel } from '../constants/admin-audit-log.constants';
import { ADMIN_AUDIT_ACTION, type AdminAuditLogItemDto } from '../types/admin-audit-log.types';
import { formatAuditDetailValue, formatAuditTimestamp, resolveAuditActorDisplay } from '../utils/admin-audit-log.utils';
import styles from './admin-audit-log-table.module.css';

interface AdminAuditLogDetailsProps {
    log: AdminAuditLogItemDto | null;
    onClose: () => void;
    renderResourceValue?: (log: AdminAuditLogItemDto) => React.ReactNode;
}

export const AdminAuditLogDetails: React.FC<AdminAuditLogDetailsProps> = ({ log, onClose, renderResourceValue }) => {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    if (!log) {
        return null;
    }

    const handleCopy = async (key: string, value: string) => {
        if (!value || typeof navigator === 'undefined' || !navigator.clipboard) {
            return;
        }
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            window.setTimeout(() => {
                setCopiedKey((current) => (current === key ? null : current));
            }, 1500);
        } catch {
            // Clipboard access may be blocked in non-secure contexts; keep UI interactive.
        }
    };

    const detailEntries =
        log.details && typeof log.details === 'object' && !Array.isArray(log.details)
            ? Object.entries(log.details)
            : [];
    const isLumenSkipped = log.action === ADMIN_AUDIT_ACTION.LUMEN_MANUAL_TRIGGERED && log.details?.triggered === false;
    const actor = resolveAuditActorDisplay(log);

    return (
        <AdminModal
            isOpen={Boolean(log)}
            onClose={onClose}
            title={getAdminAuditActionLabel(log.action)}
            subtitle={`${getAdminAuditResourceLabel(log.resourceType)} • ${formatAuditTimestamp(log.createdAt, true)}`}
            size="lg"
        >
            <div className={styles.detailsBody}>
                {isLumenSkipped && (
                    <span className={`${styles.badge} ${styles.badgeSkipped}`}>
                        Manual Lumen trigger skipped (no recommendation generated)
                    </span>
                )}

                <div className={styles.detailGrid}>
                    <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Audit Entry ID</div>
                        <div className={styles.detailValueRow}>
                            <span className={styles.monoId}>{log.id || '—'}</span>
                            {log.id && (
                                <button
                                    type="button"
                                    className={styles.copyButton}
                                    aria-label="Copy audit entry ID"
                                    onClick={() => void handleCopy('id', log.id)}
                                >
                                    {copiedKey === 'id' ? 'Copied' : 'Copy'}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Actor</div>
                        <div className={styles.detailValue}>{actor.primary}</div>
                        {actor.secondary && <div className={styles.secondaryText}>{actor.secondary}</div>}
                        {log.adminId && log.adminId !== actor.primary && log.adminId !== actor.secondary && (
                            <div className={styles.secondaryText}>ID: {log.adminId}</div>
                        )}
                    </div>

                    <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Resource</div>
                        <div className={styles.detailValue}>{getAdminAuditResourceLabel(log.resourceType)}</div>
                        <div className={styles.detailValueRow}>
                            {renderResourceValue ? (
                                renderResourceValue(log)
                            ) : (
                                <span className={styles.monoId}>{log.resourceId || '—'}</span>
                            )}
                            {log.resourceId && (
                                <button
                                    type="button"
                                    className={styles.copyButton}
                                    aria-label="Copy resource ID"
                                    onClick={() => void handleCopy('resourceId', log.resourceId)}
                                >
                                    {copiedKey === 'resourceId' ? 'Copied' : 'Copy'}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className={styles.detailItem}>
                        <div className={styles.detailLabel}>Network Metadata</div>
                        <div className={styles.detailValue}>IP: {log.ipAddress || 'Not recorded'}</div>
                        <div className={styles.secondaryText}>Agent: {log.userAgent || 'Not recorded'}</div>
                    </div>
                </div>

                <div>
                    <h3 className={styles.sectionTitle}>Action Metadata</h3>
                    {detailEntries.length === 0 ? (
                        <p className={styles.emptyDetails}>No additional metadata recorded for this event.</p>
                    ) : (
                        <div className={styles.detailGrid}>
                            {detailEntries.map(([key, value]) => (
                                <div key={key} className={styles.detailItem}>
                                    <div className={styles.detailLabel}>{key}</div>
                                    <div className={styles.detailValue}>{formatAuditDetailValue(value)}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AdminModal>
    );
};
