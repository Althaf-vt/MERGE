import React from 'react';
import type { BillingTransactionDto, CreditHistoryTableProps } from '../../types/billing.types';
import { TRANSACTION_STATUS_CONFIG } from '../../constants/billing.constants';
import { DataTable } from '../../../../shared/components/tables';
import type { DataTableColumn } from '../../../../shared/types/ui.types';
import styles from './credit-history-table.module.css';

export const CreditHistoryTable: React.FC<CreditHistoryTableProps> = ({
    transactions = [],
    total = 0,
    page,
    limit,
    isLoading = false,
    onPageChange,
}) => {
    const formatDate = (dateStr: string) => {
        try {
            return new Date(dateStr).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
            });
        } catch {
            return dateStr;
        }
    };

    const formatShortDate = (dateStr: string) => {
        const parsed = new Date(dateStr);
        if (Number.isNaN(parsed.getTime())) {
            return dateStr;
        }
        const day = String(parsed.getDate()).padStart(2, '0');
        const month = String(parsed.getMonth() + 1).padStart(2, '0');
        const year = String(parsed.getFullYear()).slice(-2);
        return `${day}-${month}-${year}`;
    };

    const getActivityDetails = (tx: BillingTransactionDto) => {
        if (tx.type === 'CREDIT_PURCHASE') {
            return {
                label: 'Pack Purchase',
                iconType: 'PURCHASE',
            };
        }
        if (tx.type === 'CREDIT_SPENT') {
            return {
                label: 'Priority Intro',
                iconType: 'USAGE',
            };
        }
        if (tx.type === 'REFUND') {
            return {
                label: 'Refund / Adjustment',
                iconType: 'OTHER',
            };
        }
        return {
            label: 'Subscription',
            iconType: 'OTHER',
        };
    };

    const getStatusClass = (status: string) => {
        const config = TRANSACTION_STATUS_CONFIG[status];
        if (!config) return styles.badgeSuccess;
        switch (config.variant) {
            case 'success':
                return styles.badgeSuccess;
            case 'warning':
                return styles.badgePending;
            case 'danger':
                return styles.badgeFailed;
            default:
                return styles.badgeRefunded;
        }
    };

    const renderDelta = (delta?: number | null) => {
        if (delta === undefined || delta === null || delta === 0) {
            return <span className={`${styles.deltaBadge} ${styles.deltaNeutral}`}>—</span>;
        }
        const unitLabel = Math.abs(delta) === 1 ? 'Credit' : 'Credits';
        if (delta > 0) {
            return (
                <span className={`${styles.deltaBadge} ${styles.deltaPositive}`}>
                    +{delta} {unitLabel}
                </span>
            );
        }
        return (
            <span className={`${styles.deltaBadge} ${styles.deltaNegative}`}>
                {delta} {unitLabel}
            </span>
        );
    };

    const columns: DataTableColumn<BillingTransactionDto>[] = [
        {
            id: 'date',
            header: 'Date',
            render: (tx) => (
                <>
                    <span className={`${styles.dateText} ${styles.dateDesktop}`}>{formatDate(tx.createdAt)}</span>
                    <span className={`${styles.dateText} ${styles.dateMobile}`}>{formatShortDate(tx.createdAt)}</span>
                </>
            ),
        },
        {
            id: 'activity',
            header: 'Activity',
            render: (tx) => {
                const activity = getActivityDetails(tx);
                return (
                    <div className={styles.activityWrapper}>
                        <div
                            className={`${styles.activityIcon} ${
                                activity.iconType === 'PURCHASE'
                                    ? styles.activityIconPurchase
                                    : activity.iconType === 'USAGE'
                                      ? styles.activityIconUsage
                                      : styles.activityIconOther
                            }`}
                            aria-hidden="true"
                        >
                            {activity.iconType === 'PURCHASE' ? (
                                <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                            ) : (
                                <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </svg>
                            )}
                        </div>
                        <span className={styles.activityLabel}>{activity.label}</span>
                    </div>
                );
            },
        },
        {
            id: 'description',
            header: 'Description',
            render: (tx) => (
                <span className={styles.descriptionText} title={tx.description}>
                    {tx.description}
                </span>
            ),
        },
        {
            id: 'creditsDelta',
            header: 'Credits',
            render: (tx) => renderDelta(tx.creditsDelta),
        },
        {
            id: 'status',
            header: 'Status',
            render: (tx) => {
                const statusLabel = TRANSACTION_STATUS_CONFIG[tx.status]?.label || tx.status;
                return <span className={`${styles.statusBadge} ${getStatusClass(tx.status)}`}>{statusLabel}</span>;
            },
        },
    ];

    return (
        <div className={styles.tableSurface}>
            <DataTable<BillingTransactionDto>
                columns={columns}
                data={transactions}
                keyExtractor={(tx) => tx.id}
                isLoading={isLoading}
                page={page}
                limit={limit}
                total={total}
                onPageChange={onPageChange}
                emptyTitle="No credit activity yet"
                emptyDescription="Credit pack purchases and priority introduction activity will appear here."
                emptyIcon={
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
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                }
            />
        </div>
    );
};
