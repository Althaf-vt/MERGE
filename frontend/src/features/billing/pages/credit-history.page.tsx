import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE } from '../../../shared/components/motion';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { useGetBillingHistoryQuery, useGetUserCreditBalanceQuery } from '../api/billing.api';
import { CreditHistoryTable } from '../components/history/credit-history-table.component';
import { BILLING_ROUTES } from '../constants/billing.constants';
import styles from './credit-history.module.css';

export const CreditHistoryPage: React.FC = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [page, setPage] = useState(1);
    const limit = 10;

    const { data: historyResponse, isLoading: isHistoryLoading } = useGetBillingHistoryQuery({ page, limit });
    const { data: balanceResponse, isLoading: isBalanceLoading } = useGetUserCreditBalanceQuery();

    const creditBalance = balanceResponse?.data;
    const availableCredits = creditBalance?.balance ?? 0;
    const transactions = historyResponse?.data ?? [];

    const totalPurchasedInView = transactions
        .filter((t) => t.type === 'CREDIT_PURCHASE' && t.status === 'COMPLETED')
        .reduce((sum, t) => sum + (t.creditsDelta || 0), 0);

    const totalUsedInView = transactions
        .filter((t) => t.type === 'CREDIT_SPENT' && t.status === 'COMPLETED')
        .reduce((sum, t) => sum + Math.abs(t.creditsDelta || 0), 0);

    const formatDate = (dateStr?: string | null) => {
        if (!dateStr) return 'Never';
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
        <motion.div
            className={styles.pageContainer}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.36, ease: EXPO_EASE }}
        >
            <motion.button
                type="button"
                className={styles.backButton}
                onClick={() => navigate(BILLING_ROUTES.HUB)}
                aria-label="Back to Subscription & Credits"
                whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            >
                <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>Subscription & Credits</span>
            </motion.button>

            <PageHeader title="Credit History & Ledger" />

            <motion.div
                className={styles.overviewCard}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: shouldReduceMotion ? 0 : 0.36,
                    delay: shouldReduceMotion ? 0 : 0.05,
                    ease: EXPO_EASE,
                }}
            >
                <div className={styles.overviewLeft}>
                    <div className={styles.balanceIcon} aria-hidden="true">
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                    </div>
                    <div className={styles.balanceContent}>
                        <span className={styles.balanceLabel}>Available Balance</span>
                        <div className={styles.balanceValueRow}>
                            <span className={styles.balanceValue}>{isBalanceLoading ? '...' : availableCredits}</span>
                            <span className={styles.balanceUnit}>{availableCredits === 1 ? 'Credit' : 'Credits'}</span>
                        </div>
                    </div>
                </div>

                <div className={styles.divider} aria-hidden="true" />

                <div className={styles.metricsGroup}>
                    <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>Recent Purchased</span>
                        <span className={`${styles.metricValue} ${styles.metricPositive}`}>
                            {isHistoryLoading ? '...' : `+${totalPurchasedInView}`}
                        </span>
                    </div>

                    <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>Recent Used</span>
                        <span className={`${styles.metricValue} ${styles.metricNegative}`}>
                            {isHistoryLoading ? '...' : `-${totalUsedInView}`}
                        </span>
                    </div>

                    <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>Last Updated</span>
                        <span className={styles.metricValue}>
                            {isBalanceLoading ? '...' : formatDate(creditBalance?.updatedAt)}
                        </span>
                    </div>

                    <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>Status</span>
                        <span className={availableCredits > 0 ? styles.statusBadgeActive : styles.statusBadgeZero}>
                            {availableCredits > 0 ? 'Active' : 'Zero Balance'}
                        </span>
                    </div>
                </div>

                <motion.button
                    type="button"
                    className={styles.buyCreditsButton}
                    onClick={() => navigate(BILLING_ROUTES.HUB)}
                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                >
                    Buy Credits
                </motion.button>
            </motion.div>

            <motion.div
                className={styles.tableSection}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: shouldReduceMotion ? 0 : 0.38,
                    delay: shouldReduceMotion ? 0 : 0.1,
                    ease: EXPO_EASE,
                }}
            >
                <CreditHistoryTable
                    transactions={historyResponse?.data ?? []}
                    total={historyResponse?.meta?.total ?? 0}
                    page={page}
                    limit={limit}
                    isLoading={isHistoryLoading}
                    onPageChange={(newPage) => setPage(newPage)}
                />
            </motion.div>
        </motion.div>
    );
};
