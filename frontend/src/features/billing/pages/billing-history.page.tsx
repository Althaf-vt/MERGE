import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE } from '../../../shared/components/motion';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { useGetBillingHistoryQuery, useGetUserSubscriptionQuery, useGetPlansQuery } from '../api/billing.api';
import { BillingHistoryTable } from '../components/history/billing-history-table.component';
import { BILLING_ROUTES } from '../constants/billing.constants';
import styles from './billing-history.module.css';

export const BillingHistoryPage: React.FC = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [page, setPage] = useState(1);
    const limit = 10;

    const { data: historyResponse, isLoading: isHistoryLoading } = useGetBillingHistoryQuery({ page, limit });
    const { data: subscriptionResponse, isLoading: isSubscriptionLoading } = useGetUserSubscriptionQuery();
    const { data: plansResponse } = useGetPlansQuery();

    const subscription = subscriptionResponse?.data ?? null;
    const plans = plansResponse?.data ?? [];
    const activePlan = plans.find((p) => p.id === subscription?.planId);

    const isSubscriptionActive = subscription?.status === 'ACTIVE';
    const planName = isSubscriptionActive
        ? activePlan?.name
            ? `${activePlan.name} Membership`
            : 'Premium Membership'
        : 'Free Plan';

    const formatBannerDate = (dateStr?: string) => {
        if (!dateStr) return '';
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

    const formatShortBannerDate = (dateStr?: string) => {
        if (!dateStr) return '';
        const parsed = new Date(dateStr);
        if (Number.isNaN(parsed.getTime())) {
            return dateStr;
        }
        const day = String(parsed.getDate()).padStart(2, '0');
        const month = String(parsed.getMonth() + 1).padStart(2, '0');
        const year = String(parsed.getFullYear()).slice(-2);
        return `${day}-${month}-${year}`;
    };

    const dateLabelPrefix =
        isSubscriptionActive && subscription?.currentPeriodEnd
            ? subscription.autoRenew
                ? 'Next billing date: '
                : 'Access expires on: '
            : null;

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

            <PageHeader title="Billing & Invoices" />

            <motion.div
                className={`${styles.summaryBanner} ${isSubscriptionActive ? styles.summaryBannerActive : ''}`}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: shouldReduceMotion ? 0 : 0.36,
                    delay: shouldReduceMotion ? 0 : 0.05,
                    ease: EXPO_EASE,
                }}
            >
                <div className={styles.summaryLeft}>
                    <div className={styles.planIconContainer} aria-hidden="true">
                        <svg
                            width="20"
                            height="20"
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
                    </div>
                    <div className={styles.summaryDetails}>
                        <div className={styles.planHeaderRow}>
                            <h3 className={styles.planTitle}>
                                {isSubscriptionLoading ? 'Loading membership...' : planName}
                            </h3>
                            <span className={isSubscriptionActive ? styles.activeBadge : styles.inactiveBadge}>
                                {isSubscriptionActive ? 'Active' : 'Free'}
                            </span>
                        </div>
                        <p className={styles.summaryDate}>
                            {dateLabelPrefix ? (
                                <>
                                    <span>{dateLabelPrefix}</span>
                                    <span className={styles.dateDesktop}>
                                        {formatBannerDate(subscription?.currentPeriodEnd)}
                                    </span>
                                    <span className={styles.dateMobile}>
                                        {formatShortBannerDate(subscription?.currentPeriodEnd)}
                                    </span>
                                </>
                            ) : (
                                'Upgrade to Premium to unlock Scene Partner coaching and priority matching.'
                            )}
                        </p>
                    </div>
                </div>

                <motion.button
                    type="button"
                    className={styles.manageButton}
                    onClick={() => navigate(isSubscriptionActive ? BILLING_ROUTES.MANAGE : BILLING_ROUTES.HUB)}
                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                >
                    <span className={styles.manageLabelDesktop}>
                        {isSubscriptionActive ? 'Manage Subscription' : 'Upgrade Plan'}
                    </span>
                    <span className={styles.manageLabelMobile}>{isSubscriptionActive ? 'Manage' : 'Upgrade'}</span>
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
                <BillingHistoryTable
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
