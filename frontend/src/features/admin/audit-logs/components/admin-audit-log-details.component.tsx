import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import {
    ADMIN_PERMISSIONS,
    ADMIN_ROLES,
    type AdminPermission,
} from '../../../../shared/admin/constants/admin-rbac.constants';
import listStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { getAdminAuditActionLabel, getAdminAuditResourceLabel } from '../constants/admin-audit-log.constants';
import {
    ADMIN_AUDIT_ACTION,
    ADMIN_AUDIT_RESOURCE_TYPE,
    type AdminAuditLogItemDto,
} from '../types/admin-audit-log.types';
import { formatAuditDetailValue, formatAuditTimestamp, resolveAuditActorDisplay } from '../utils/admin-audit-log.utils';
import styles from './admin-audit-log-table.module.css';

interface AdminAuditLogDetailsProps {
    log: AdminAuditLogItemDto | null;
    onClose: () => void;
    renderResourceValue?: (log: AdminAuditLogItemDto) => React.ReactNode;
}

function resolveVerifiedResourceRoute(
    log: AdminAuditLogItemDto,
    isSuperAdmin: boolean,
    hasAnyPermission: (permissions: readonly AdminPermission[]) => boolean,
): string | null {
    const trimmedId = log.resourceId?.trim();
    if (!trimmedId) {
        return null;
    }
    const encodedId = encodeURIComponent(trimmedId);

    switch (log.resourceType) {
        case ADMIN_AUDIT_RESOURCE_TYPE.REPORT:
            return hasAnyPermission([ADMIN_PERMISSIONS.REPORTS_VIEW, ADMIN_PERMISSIONS.REPORTS_MANAGE])
                ? APP_ROUTES.ADMIN.REPORT_DETAIL(encodedId)
                : null;
        case ADMIN_AUDIT_RESOURCE_TYPE.SUPPORT_TICKET:
            return hasAnyPermission([
                ADMIN_PERMISSIONS.SUPPORT_VIEW,
                ADMIN_PERMISSIONS.SUPPORT_MANAGE,
                ADMIN_PERMISSIONS.SUPPORT_ASSIGN,
                ADMIN_PERMISSIONS.SUPPORT_TRIAGE,
                ADMIN_PERMISSIONS.SUPPORT_SAFETY_REVIEW,
                ADMIN_PERMISSIONS.SUPPORT_OVERRIDE,
            ])
                ? APP_ROUTES.ADMIN.SUPPORT_TICKET_DETAIL(encodedId)
                : null;
        case ADMIN_AUDIT_RESOURCE_TYPE.USER:
        case ADMIN_AUDIT_RESOURCE_TYPE.MODERATION:
            return hasAnyPermission([ADMIN_PERMISSIONS.USERS_VIEW]) ? APP_ROUTES.ADMIN.USER_DETAILS(encodedId) : null;
        case ADMIN_AUDIT_RESOURCE_TYPE.SCENARIO:
            return hasAnyPermission([ADMIN_PERMISSIONS.SCENE_PARTNER_MANAGE])
                ? APP_ROUTES.ADMIN.SCENARIO_DETAIL(encodedId)
                : null;
        case ADMIN_AUDIT_RESOURCE_TYPE.SETTINGS:
        case ADMIN_AUDIT_RESOURCE_TYPE.SYSTEM:
            return hasAnyPermission([ADMIN_PERMISSIONS.SETTINGS_VIEW]) ? APP_ROUTES.ADMIN.SETTINGS : null;
        case ADMIN_AUDIT_RESOURCE_TYPE.ADMIN:
            return isSuperAdmin ? APP_ROUTES.ADMIN.MANAGEMENT_DETAILS(encodedId) : null;
        default:
            return null;
    }
}

export const AdminAuditLogDetails: React.FC<AdminAuditLogDetailsProps> = ({ log, onClose, renderResourceValue }) => {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const { admin } = useAppSelector((state) => state.adminAuth);

    if (!log) {
        return null;
    }

    const isSuperAdmin = admin?.role === ADMIN_ROLES.SUPER_ADMIN;
    const hasAnyPermission = (permissions: readonly AdminPermission[]) =>
        isSuperAdmin || permissions.some((permission) => admin?.permissions?.includes(permission));
    const verifiedRoute = resolveVerifiedResourceRoute(log, isSuperAdmin, hasAnyPermission);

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
            contentClassName={styles.detailsModal}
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
                            <span className={styles.detailValue}>{log.id || '—'}</span>
                            {log.id && (
                                <button
                                    type="button"
                                    className={`${listStyles.actionButton} ${styles.copyButton}`}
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
                            ) : verifiedRoute ? (
                                <Link
                                    to={verifiedRoute}
                                    className={`${styles.detailValue} ${styles.resourceLink}`}
                                    onClick={onClose}
                                >
                                    {log.resourceId}
                                </Link>
                            ) : (
                                <span className={styles.detailValue}>{log.resourceId || '—'}</span>
                            )}
                            {log.resourceId && (
                                <button
                                    type="button"
                                    className={`${listStyles.actionButton} ${styles.copyButton}`}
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
