import React, { useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { AdminPagination } from '../../../../shared/admin/components/admin-pagination.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import listStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import { useGetAdminAuditLogsQuery } from '../api/admin-audit-logs.api';
import { AdminAuditLogDetails } from '../components/admin-audit-log-details.component';
import { AdminAuditLogFilters } from '../components/admin-audit-log-filters.component';
import { AdminAuditLogTable } from '../components/admin-audit-log-table.component';
import { ADMIN_AUDIT_LOG_DEFAULT_LIMIT, ADMIN_AUDIT_LOG_DEFAULT_PAGE } from '../constants/admin-audit-log.constants';
import type { AdminAuditLogItemDto, GetAdminAuditLogsQuery } from '../types/admin-audit-log.types';
import styles from './admin-audit-logs.module.css';

function extractErrorStatus(error: unknown): number | null {
    if (!error || typeof error !== 'object') {
        return null;
    }
    const candidate = error as { status?: unknown };
    return typeof candidate.status === 'number' ? candidate.status : null;
}

interface AdminAuditLogsContentProps {
    canViewAuditLogs: boolean;
}

const AdminAuditLogsContent: React.FC<AdminAuditLogsContentProps> = ({ canViewAuditLogs }) => {
    const [page, setPage] = useState<number>(ADMIN_AUDIT_LOG_DEFAULT_PAGE);
    const [appliedFilters, setAppliedFilters] = useState<GetAdminAuditLogsQuery>({});
    const [filterResetKey, setFilterResetKey] = useState<number>(0);
    const [selectedLog, setSelectedLog] = useState<AdminAuditLogItemDto | null>(null);
    const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

    const activeQuery = useMemo<GetAdminAuditLogsQuery>(
        () => ({
            ...appliedFilters,
            page,
            limit: ADMIN_AUDIT_LOG_DEFAULT_LIMIT,
        }),
        [appliedFilters, page],
    );

    const { currentData, isFetching, isError, error, refetch } = useGetAdminAuditLogsQuery(activeQuery, {
        skip: !canViewAuditLogs,
    });

    const errorStatus = extractErrorStatus(error);
    const isForbiddenError = errorStatus === 403;
    const isUnauthorizedError = errorStatus === 401;
    const isAccessRevoked = !canViewAuditLogs || isForbiddenError || isUnauthorizedError;

    const total = !isAccessRevoked ? (currentData?.meta?.total ?? 0) : 0;
    const limit = !isAccessRevoked
        ? (currentData?.meta?.limit ?? ADMIN_AUDIT_LOG_DEFAULT_LIMIT)
        : ADMIN_AUDIT_LOG_DEFAULT_LIMIT;
    const rows: readonly AdminAuditLogItemDto[] = !isAccessRevoked ? (currentData?.data ?? []) : [];

    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
    if (!isAccessRevoked && !isFetching && currentData && total > 0 && rows.length === 0 && page > totalPages) {
        setPage(totalPages);
    }

    const visibleSelectedLog = isAccessRevoked ? null : selectedLog;
    const hasActiveFilters = Object.keys(appliedFilters).length > 0;

    const handleApplyFilters = (nextFilters: GetAdminAuditLogsQuery) => {
        setSelectedLog(null);
        setAppliedFilters(nextFilters);
        setPage(ADMIN_AUDIT_LOG_DEFAULT_PAGE);
    };

    const handleClearFilters = () => {
        setSelectedLog(null);
        setAppliedFilters({});
        setPage(ADMIN_AUDIT_LOG_DEFAULT_PAGE);
        setFilterResetKey((prev) => prev + 1);
    };

    const handleSelectLog = (log: AdminAuditLogItemDto, triggerElement: HTMLButtonElement) => {
        lastTriggerRef.current = triggerElement;
        setSelectedLog(log);
    };

    const handleCloseDetails = () => {
        setSelectedLog(null);
        window.requestAnimationFrame(() => {
            lastTriggerRef.current?.focus();
        });
    };

    const isInitialOrFilterLoading = !isAccessRevoked && isFetching && !currentData;

    return (
        <MotionConfig reducedMotion="user">
            <AdminPageTransition className={`${listStyles.container} ${styles.page}`}>
                <header className={listStyles.header}>
                    <div>
                        <h1 className={listStyles.title}>Audit Logs</h1>
                        <p className={listStyles.subtitle}>
                            Read-only activity history across Settings, Moderation, Reports, Lumen, and Support.
                        </p>
                    </div>
                    {!isAccessRevoked && (
                        <button
                            type="button"
                            className={listStyles.actionButton}
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >
                            {isFetching ? 'Refreshing…' : 'Refresh'}
                        </button>
                    )}
                </header>

                <div className={styles.srOnly} role="status" aria-live="polite">
                    {isFetching
                        ? 'Loading audit logs.'
                        : !isAccessRevoked && currentData
                          ? `Loaded ${rows.length} of ${total} audit log entries.`
                          : ''}
                </div>

                {isAccessRevoked ? (
                    <div role="alert" className={styles.errorCard}>
                        <span>
                            {isUnauthorizedError
                                ? 'Your admin session has expired. Please sign in again to view audit logs.'
                                : 'You do not have permission to view admin audit logs.'}
                        </span>
                    </div>
                ) : (
                    <>
                        <AdminAuditLogFilters
                            key={filterResetKey}
                            onApply={handleApplyFilters}
                            onClear={handleClearFilters}
                        />

                        {isError ? (
                            <div role="alert" className={styles.errorCard}>
                                <span>Unable to load audit logs right now. Please try again.</span>
                                <button
                                    type="button"
                                    className={listStyles.actionButton}
                                    disabled={isFetching}
                                    onClick={() => void refetch()}
                                >
                                    Retry
                                </button>
                            </div>
                        ) : (
                            <>
                                <AdminAuditLogTable
                                    logs={rows}
                                    isLoading={isInitialOrFilterLoading}
                                    isFetching={isFetching}
                                    emptyMessage={
                                        hasActiveFilters
                                            ? 'NO AUDIT LOGS MATCH THE CURRENT FILTERS.'
                                            : 'NO AUDIT LOGS HAVE BEEN RECORDED YET.'
                                    }
                                    onSelectLog={handleSelectLog}
                                />
                                {rows.length > 0 && (
                                    <AdminPagination
                                        className={styles.pagination}
                                        page={page}
                                        limit={limit}
                                        total={total}
                                        isLoading={isFetching}
                                        onPageChange={(nextPage) => {
                                            setSelectedLog(null);
                                            setPage(nextPage);
                                        }}
                                    />
                                )}
                            </>
                        )}
                    </>
                )}
            </AdminPageTransition>
            {visibleSelectedLog && <AdminAuditLogDetails log={visibleSelectedLog} onClose={handleCloseDetails} />}
        </MotionConfig>
    );
};

export const AdminAuditLogsPage: React.FC = () => {
    const { admin, isAuthenticated } = useAppSelector((state) => state.adminAuth);
    const canViewAuditLogs = Boolean(
        isAuthenticated &&
        admin &&
        (admin.role === ADMIN_ROLES.SUPER_ADMIN || admin.permissions?.includes(ADMIN_PERMISSIONS.AUDIT_LOGS_VIEW)),
    );
    const sessionKey = canViewAuditLogs ? (admin?.id ?? 'anon') : 'denied';

    return <AdminAuditLogsContent key={sessionKey} canViewAuditLogs={canViewAuditLogs} />;
};
