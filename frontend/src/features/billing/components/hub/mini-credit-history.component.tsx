import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { MiniCreditHistoryProps } from '../../types/billing.types';
import { TRANSACTION_TYPE_CONFIG } from '../../constants/billing.constants';
import styles from './mini-credit-history.module.css';

export const MiniCreditHistory: React.FC<MiniCreditHistoryProps> = ({
    transactions = [],
    isLoading = false,
    onViewAll,
}) => {
    const shouldReduceMotion = useReducedMotion();

    if (isLoading) {
        return (
            <div className={styles.card}>
                <div className={styles.header}>
                    <div className={styles.skeleton} style={{ width: '126px', height: '1.2rem' }} />
                    <div
                        className={styles.skeleton}
                        style={{ width: '66px', height: '1.5rem', borderRadius: '9999px' }}
                    />
                </div>
                <div className={styles.list}>
                    <div className={styles.item}>
                        <div className={styles.skeleton} style={{ width: '148px', height: '0.95rem' }} />
                        <div
                            className={styles.skeleton}
                            style={{ width: '74px', height: '1.2rem', borderRadius: '9999px' }}
                        />
                    </div>
                    <div className={styles.item}>
                        <div className={styles.skeleton} style={{ width: '128px', height: '0.95rem' }} />
                        <div
                            className={styles.skeleton}
                            style={{ width: '74px', height: '1.2rem', borderRadius: '9999px' }}
                        />
                    </div>
                </div>
            </div>
        );
    }

    const creditTransactions = transactions
        .filter((tx) => tx.type === 'CREDIT_PURCHASE' || tx.type === 'CREDIT_SPENT' || tx.creditsDelta !== 0)
        .slice(0, 3);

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

    return (
        <div className={styles.card}>
            <div className={styles.header}>
                <h3 className={styles.title}>Credit History</h3>
                {onViewAll && (
                    <motion.button
                        type="button"
                        className={styles.viewAllLink}
                        onClick={onViewAll}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                    >
                        View All
                    </motion.button>
                )}
            </div>

            {creditTransactions.length === 0 ? (
                <div className={styles.emptyState}>No credit activity yet.</div>
            ) : (
                <div className={styles.list}>
                    {creditTransactions.map((item) => {
                        const typeConfig = TRANSACTION_TYPE_CONFIG[item.type];
                        const isPositive = item.creditsDelta > 0;
                        const unitLabel = Math.abs(item.creditsDelta) === 1 ? 'Credit' : 'Credits';
                        const deltaFormatted = isPositive
                            ? `+${item.creditsDelta} ${unitLabel}`
                            : `${item.creditsDelta} ${unitLabel}`;

                        const displayLabel = item.description || (typeConfig ? typeConfig.label : item.type);

                        return (
                            <div key={item.id} className={styles.item}>
                                <div className={styles.itemLeft}>
                                    <span className={styles.itemActivity}>{displayLabel}</span>
                                    <span className={styles.itemDate}>{formatDate(item.createdAt)}</span>
                                </div>
                                <span
                                    className={`${styles.deltaBadge} ${isPositive ? styles.deltaPositive : styles.deltaNegative}`}
                                >
                                    {deltaFormatted}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
