import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BillingHistoryTableProps, BillingTransactionDto } from '../../types/billing.types';
import { TRANSACTION_STATUS_CONFIG } from '../../constants/billing.constants';
import { formatCurrencyDisplay } from '../../utils/currency.util';
import { DataTable } from '../../../../shared/components/tables';
import type { DataTableColumn } from '../../../../shared/types/ui.types';
import styles from './billing-history-table.module.css';

export const BillingHistoryTable: React.FC<BillingHistoryTableProps> = ({
    transactions = [],
    total = 0,
    page,
    limit,
    isLoading = false,
    onPageChange,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const [copiedId, setCopiedId] = useState<string | null>(null);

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

    const handleCopy = (id: string, text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const getStatusClass = (status: string) => {
        const config = TRANSACTION_STATUS_CONFIG[status];
        if (!config) return styles.badgeSuccess;
        switch (config.variant) {
            case 'success':
                return styles.badgeSuccess;
            case 'warning':
                return styles.badgeWarning;
            case 'danger':
                return styles.badgeDanger;
            default:
                return styles.badgeSuccess;
        }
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
            id: 'description',
            header: 'Description',
            render: (tx) => <span className={styles.descriptionText}>{tx.description}</span>,
        },
        {
            id: 'amount',
            header: 'Amount',
            render: (tx) => (
                <span className={styles.amountText}>{formatCurrencyDisplay(tx.amount?.formatted) || 'Free'}</span>
            ),
        },
        {
            id: 'status',
            header: 'Status',
            render: (tx) => {
                const statusMeta = TRANSACTION_STATUS_CONFIG[tx.status] || { label: tx.status };
                return <span className={`${styles.badge} ${getStatusClass(tx.status)}`}>{statusMeta.label}</span>;
            },
        },
        {
            id: 'receipt',
            header: 'Receipt',
            render: (tx) => {
                const referenceText = tx.receiptNumber || tx.gatewayPaymentId || tx.referenceId || tx.id;
                const isCopied = copiedId === tx.id;
                return (
                    <div className={styles.receiptWrapper}>
                        <span className={styles.receiptCode}>
                            {referenceText ? `${referenceText.slice(0, 12)}...` : '—'}
                        </span>
                        {referenceText && (
                            <motion.button
                                type="button"
                                className={`${styles.copyButton} ${isCopied ? styles.copyButtonDone : ''}`}
                                onClick={() => handleCopy(tx.id, referenceText)}
                                aria-label="Copy receipt reference"
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                            >
                                <span className={styles.copyLabelDesktop}>{isCopied ? 'Copied' : 'Copy'}</span>
                                <span className={styles.copyLabelMobile}>{isCopied ? 'Copied' : 'Copy ID'}</span>
                            </motion.button>
                        )}
                    </div>
                );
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
                emptyTitle="No billing transactions yet"
                emptyDescription="Your subscription and credit pack transactions will appear here."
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
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                    </svg>
                }
            />
        </div>
    );
};
