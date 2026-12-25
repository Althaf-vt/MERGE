import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import styles from './data-table.module.css';
import type { DataTableProps } from '../../types/ui.types';

const getVisiblePages = (current: number, totalPages: number): (number | 'ellipsis-left' | 'ellipsis-right')[] => {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
    if (current > 3) pages.push('ellipsis-left');
    const start = Math.max(2, current - 1);
    const end = Math.min(totalPages - 1, current + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (current < totalPages - 2) pages.push('ellipsis-right');
    pages.push(totalPages);
    return pages;
};

export function DataTable<T>({
    columns,
    data,
    keyExtractor,
    isLoading = false,
    skeletonRowCount = 5,
    emptyTitle = 'No records found',
    emptyDescription = 'There are no items to display at this time.',
    emptyIcon,
    emptyStateNode,
    page,
    limit,
    total,
    onPageChange,
    wrapperClassName = '',
    tableClassName = '',
    onRowClick,
}: DataTableProps<T>): React.ReactElement {
    const shouldReduceMotion = useReducedMotion();
    const isPaginationEnabled =
        page !== undefined && limit !== undefined && total !== undefined && onPageChange !== undefined;
    const totalPages = isPaginationEnabled ? Math.ceil(total / limit) || 1 : 1;
    const startIndex = isPaginationEnabled ? (total === 0 ? 0 : (page - 1) * limit + 1) : 1;
    const endIndex = isPaginationEnabled ? Math.min(page * limit, total) : data.length;

    return (
        <div className={`${styles.card} ${wrapperClassName}`.trim()}>
            <div className={styles.tableContainer}>
                <table className={`${styles.table} ${tableClassName}`.trim()}>
                    <thead>
                        <tr>
                            {columns.map((column, colIndex) => (
                                <th
                                    key={column.id || `col-${colIndex}`}
                                    className={`${styles.th} ${column.className || ''}`.trim()}
                                    style={column.headerStyle}
                                >
                                    {column.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            Array.from({ length: skeletonRowCount }).map((_, rowIndex) => (
                                <tr key={`skeleton-${rowIndex}`} className={styles.tr}>
                                    <td colSpan={columns.length} className={styles.td}>
                                        <div className={styles.skeletonRow} />
                                    </td>
                                </tr>
                            ))
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length}>
                                    {emptyStateNode || (
                                        <div className={styles.emptyState}>
                                            <div className={styles.emptyIcon}>
                                                {emptyIcon || (
                                                    <svg
                                                        width="24"
                                                        height="24"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <rect x="2" y="4" width="20" height="16" rx="2" />
                                                        <line x1="2" y1="10" x2="22" y2="10" />
                                                    </svg>
                                                )}
                                            </div>
                                            <h4 className={styles.emptyTitle}>{emptyTitle}</h4>
                                            <p className={styles.emptyDescription}>{emptyDescription}</p>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ) : (
                            data.map((item, index) => (
                                <tr
                                    key={keyExtractor(item, index)}
                                    className={`${styles.tr} ${onRowClick ? styles.clickableRow : ''}`.trim()}
                                    onClick={() => onRowClick?.(item, index)}
                                >
                                    {columns.map((column, colIndex) => (
                                        <td
                                            key={column.id || `cell-${colIndex}`}
                                            className={`${styles.td} ${column.className || ''}`.trim()}
                                            style={column.style}
                                        >
                                            {column.render(item, index)}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {isPaginationEnabled && total > 0 && (
                <div className={styles.paginationFooter}>
                    <span className={styles.paginationInfo}>
                        Showing {startIndex}–{endIndex} of {total}
                    </span>
                    <div className={styles.paginationControls}>
                        <motion.button
                            type="button"
                            className={styles.pageNavButton}
                            disabled={page <= 1 || isLoading}
                            onClick={() => onPageChange(page - 1)}
                            aria-label="Previous page"
                            whileHover={shouldReduceMotion || page <= 1 || isLoading ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion || page <= 1 || isLoading ? undefined : { scale: 0.96 }}
                        >
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <polyline points="15 18 9 12 15 6" />
                            </svg>
                            <span>Prev</span>
                        </motion.button>

                        <div className={styles.pagePillsTrack}>
                            {getVisiblePages(page, totalPages).map((item) => {
                                if (item === 'ellipsis-left' || item === 'ellipsis-right') {
                                    return (
                                        <span key={item} className={styles.pageEllipsis}>
                                            &hellip;
                                        </span>
                                    );
                                }
                                const isActive = item === page;
                                return (
                                    <button
                                        key={item}
                                        type="button"
                                        className={`${styles.pageNumberPill} ${
                                            isActive ? styles.pageNumberPillActive : ''
                                        }`}
                                        disabled={isLoading}
                                        onClick={() => onPageChange(item)}
                                        aria-label={`Page ${item}`}
                                        aria-current={isActive ? 'page' : undefined}
                                    >
                                        {isActive && !shouldReduceMotion && (
                                            <motion.span
                                                layoutId="data-table-active-page"
                                                className={styles.pageActiveHighlight}
                                                transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span className={styles.pageNumberText}>{item}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <motion.button
                            type="button"
                            className={styles.pageNavButton}
                            disabled={page >= totalPages || isLoading}
                            onClick={() => onPageChange(page + 1)}
                            aria-label="Next page"
                            whileHover={shouldReduceMotion || page >= totalPages || isLoading ? undefined : { y: -1 }}
                            whileTap={
                                shouldReduceMotion || page >= totalPages || isLoading ? undefined : { scale: 0.96 }
                            }
                        >
                            <span>Next</span>
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <polyline points="9 18 15 12 9 6" />
                            </svg>
                        </motion.button>
                    </div>
                </div>
            )}
        </div>
    );
}
