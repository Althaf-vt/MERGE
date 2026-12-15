import React, { useState } from 'react';
import { AdminPagination } from '../../../../shared/admin/components/admin-pagination.component';
import { AdminTable } from '../../../../shared/admin/components/admin-table.component';
import type { AdminTableColumn } from '../../../../shared/admin/types/admin-ui.types';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { LUMEN_STATUS_LABELS } from '../../../lumen/constants/lumen.constants';
import type { LumenRecommendationDto, LumenRecommendationStatus } from '../../../lumen/types/lumen.types';
import { useGetAdminLumenRecommendationsQuery } from '../api/admin-lumen.api';
import { ADMIN_LUMEN_PAGINATION } from '../constants/admin-lumen.constants';
import styles from '../pages/admin-lumen-management.module.css';

export const AdminLumenRecommendationsTable: React.FC = () => {
    const [page, setPage] = useState<number>(ADMIN_LUMEN_PAGINATION.DEFAULT_PAGE);
    const [statusFilter, setStatusFilter] = useState<LumenRecommendationStatus | ''>('');
    const [fallbackFilter, setFallbackFilter] = useState<'ALL' | 'YES' | 'NO'>('ALL');

    const {
        data: response,
        isLoading,
        isFetching,
        isError,
        error,
    } = useGetAdminLumenRecommendationsQuery({
        page,
        limit: ADMIN_LUMEN_PAGINATION.DEFAULT_LIMIT,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(fallbackFilter === 'YES'
            ? { aiFallbackUsed: true }
            : fallbackFilter === 'NO'
              ? { aiFallbackUsed: false }
              : {}),
    });

    const payload = response?.data;
    const items = payload?.items ?? [];

    const columns: AdminTableColumn<LumenRecommendationDto>[] = [
        { header: 'Code', render: (item) => item.recommendationCode },
        { header: 'User ID', render: (item) => item.userId },
        { header: 'Candidate ID', render: (item) => item.candidateId },
        { header: 'Score', render: (item) => `${Math.round(item.matchScore)}%` },
        { header: 'Status', render: (item) => LUMEN_STATUS_LABELS[item.status] },
        { header: 'Fallback', render: (item) => (item.aiFallbackUsed ? 'Yes' : 'No') },
        { header: 'Instant Match', render: (item) => (item.isInstantMatch ? 'Yes' : 'No') },
        {
            header: 'Created',
            render: (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'),
        },
    ];

    return (
        <div className={styles.section}>
            <div className={styles.filterBar}>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value as LumenRecommendationStatus | '');
                        setPage(ADMIN_LUMEN_PAGINATION.DEFAULT_PAGE);
                    }}
                    className={styles.select}
                    aria-label="Filter by status"
                >
                    <option value="">All Statuses</option>
                    {Object.entries(LUMEN_STATUS_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                            {label}
                        </option>
                    ))}
                </select>

                <select
                    value={fallbackFilter}
                    onChange={(e) => {
                        setFallbackFilter(e.target.value as 'ALL' | 'YES' | 'NO');
                        setPage(ADMIN_LUMEN_PAGINATION.DEFAULT_PAGE);
                    }}
                    className={styles.select}
                    aria-label="Filter by AI fallback"
                >
                    <option value="ALL">All Models</option>
                    <option value="NO">Primary AI Only</option>
                    <option value="YES">AI Fallback Used</option>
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
                        emptyMessage="No Lumen recommendations found."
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
