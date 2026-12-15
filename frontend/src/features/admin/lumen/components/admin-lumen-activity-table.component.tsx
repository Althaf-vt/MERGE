import React, { useState } from 'react';
import { AdminPagination } from '../../../../shared/admin/components/admin-pagination.component';
import { AdminTable } from '../../../../shared/admin/components/admin-table.component';
import type { AdminTableColumn } from '../../../../shared/admin/types/admin-ui.types';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { useGetAdminLumenActivityQuery } from '../api/admin-lumen.api';
import { ADMIN_LUMEN_PAGINATION, LUMEN_ACTIVITY_EVENT_LABELS } from '../constants/admin-lumen.constants';
import type { LumenActivityEventType, LumenActivityLogDto } from '../types/admin-lumen.types';
import styles from '../pages/admin-lumen-management.module.css';

export const AdminLumenActivityTable: React.FC = () => {
    const [page, setPage] = useState<number>(ADMIN_LUMEN_PAGINATION.DEFAULT_PAGE);
    const [eventTypeFilter, setEventTypeFilter] = useState<LumenActivityEventType | ''>('');

    const {
        data: response,
        isLoading,
        isFetching,
        isError,
        error,
    } = useGetAdminLumenActivityQuery({
        page,
        limit: ADMIN_LUMEN_PAGINATION.DEFAULT_LIMIT,
        ...(eventTypeFilter ? { eventType: eventTypeFilter } : {}),
    });

    const payload = response?.data;
    const items = payload?.items ?? [];

    const columns: AdminTableColumn<LumenActivityLogDto>[] = [
        {
            header: 'Event',
            render: (item) => LUMEN_ACTIVITY_EVENT_LABELS[item.eventType] ?? item.eventType,
        },
        { header: 'User ID', render: (item) => item.userId },
        { header: 'Candidate ID', render: (item) => item.candidateId ?? '—' },
        {
            header: 'Details',
            render: (item) => {
                const entries = Object.entries(item.metadata);
                return entries.length > 0 ? entries.map(([k, v]) => `${k}: ${String(v)}`).join(', ') : '—';
            },
        },
        {
            header: 'Timestamp',
            render: (item) => (item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'),
        },
    ];

    return (
        <div className={styles.section}>
            <div className={styles.filterBar}>
                <select
                    value={eventTypeFilter}
                    onChange={(e) => {
                        setEventTypeFilter(e.target.value as LumenActivityEventType | '');
                        setPage(ADMIN_LUMEN_PAGINATION.DEFAULT_PAGE);
                    }}
                    className={styles.select}
                    aria-label="Filter by activity event type"
                >
                    <option value="">All Event Types</option>
                    {Object.entries(LUMEN_ACTIVITY_EVENT_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                            {label}
                        </option>
                    ))}
                </select>
            </div>

            {isError ? (
                <div className={styles.errorBox}>{getErrorMessage(error)}</div>
            ) : (
                <>
                    <AdminTable
                        columns={columns}
                        data={items}
                        keyExtractor={(item) => item.id}
                        isLoading={isLoading}
                        isFetching={isFetching}
                        emptyMessage="No Lumen activity logs found."
                    />
                    <AdminPagination
                        page={payload?.page ?? page}
                        limit={payload?.limit ?? ADMIN_LUMEN_PAGINATION.DEFAULT_LIMIT}
                        total={payload?.total ?? 0}
                        onPageChange={setPage}
                        isLoading={isFetching}
                    />
                </>
            )}
        </div>
    );
};
