import React from 'react';
import styles from './admin-pagination.module.css';
import type { AdminPaginationProps } from '../types/admin-ui.types';

export const AdminPagination: React.FC<AdminPaginationProps> = ({
    page,
    limit,
    total,
    onPageChange,
    isLoading = false,
    className = '',
}) => {
    if (total <= 0) {
        return null;
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const startItem = (page - 1) * limit + 1;
    const endItem = Math.min(page * limit, total);

    return (
        <nav className={`${styles.pagination} ${className}`.trim()} aria-label="Admin pagination navigation">
            <span className={styles.info} aria-live="polite">
                Showing {startItem}–{endItem} of {total}
            </span>
            <div className={styles.pageControls}>
                <button
                    type="button"
                    className={styles.actionBtn}
                    disabled={page <= 1 || isLoading}
                    onClick={() => onPageChange(page - 1)}
                    aria-label="Previous page"
                >
                    Previous
                </button>
                <button
                    type="button"
                    className={styles.actionBtn}
                    disabled={page >= totalPages || isLoading}
                    onClick={() => onPageChange(page + 1)}
                    aria-label="Next page"
                >
                    Next
                </button>
            </div>
        </nav>
    );
};
