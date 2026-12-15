import React from 'react';
import { useGetAdminRevenueMetricsQuery } from '../api/admin-dashboard.api';
import { formatCount, formatCurrency, formatTimestamp } from '../utils/dashboard-formatters.util';
import styles from './admin-revenue-metrics.module.css';

export const AdminRevenueMetrics: React.FC = () => {
    const { data: response, isLoading, isFetching, isError, refetch } = useGetAdminRevenueMetricsQuery();
    const metrics = response?.data;

    const subscriptionShare =
        metrics && metrics.totalRevenue > 0
            ? Math.round((metrics.subscriptionRevenue / metrics.totalRevenue) * 100)
            : 0;
    const creditShare =
        metrics && metrics.totalRevenue > 0 ? Math.round((metrics.creditPackRevenue / metrics.totalRevenue) * 100) : 0;
    const txSuccessRate =
        metrics && metrics.totalTransactions > 0
            ? Math.round((metrics.successfulTransactions / metrics.totalTransactions) * 100)
            : 0;

    return (
        <section className={styles.panel} aria-labelledby="super-admin-revenue-title">
            <header className={styles.panelHeader}>
                <div>
                    <div className={styles.titleRow}>
                        <h2 id="super-admin-revenue-title" className={styles.panelTitle}>
                            Revenue &amp; Monetization
                        </h2>
                        <span className={styles.roleBadge}>SUPER ADMIN</span>
                    </div>
                    <p className={styles.panelSubtitle}>
                        Live subscription, credit pack, and payment transaction totals
                    </p>
                </div>
                <div className={styles.headerActions}>
                    {metrics && (
                        <span className={styles.timestamp}>Updated {formatTimestamp(metrics.generatedAt)}</span>
                    )}
                    <button
                        type="button"
                        className={styles.refreshBtn}
                        onClick={() => void refetch()}
                        disabled={isFetching}
                    >
                        {isFetching ? 'Refreshing…' : 'Refresh'}
                    </button>
                </div>
            </header>

            {isError && !metrics && (
                <div role="alert" className={styles.errorBanner}>
                    <span>Failed to load Super Admin revenue metrics.</span>
                    <button type="button" className={styles.retryBtn} onClick={() => void refetch()}>
                        Retry
                    </button>
                </div>
            )}

            {isLoading && !metrics && (
                <div className={styles.kpiGrid} aria-label="Loading revenue metrics">
                    {Array.from({ length: 4 }, (_, index) => (
                        <div key={index} className={styles.skeletonCard} />
                    ))}
                </div>
            )}

            {metrics && (
                <div className={styles.kpiGrid}>
                    <article className={styles.kpiCard}>
                        <span className={styles.kpiLabel}>Total Revenue</span>
                        <p className={styles.kpiValue}>{formatCurrency(metrics.totalRevenue, metrics.currency)}</p>
                        <span className={styles.kpiMeta}>
                            Last 30d: {formatCurrency(metrics.recentRevenue30d, metrics.currency)}
                        </span>
                    </article>

                    <article className={styles.kpiCard}>
                        <span className={styles.kpiLabel}>Subscriptions</span>
                        <p className={styles.kpiValue}>
                            {formatCurrency(metrics.subscriptionRevenue, metrics.currency)}
                        </p>
                        <span className={styles.kpiMeta}>
                            {formatCount(metrics.activeSubscriptions)} active · {subscriptionShare}% share
                        </span>
                    </article>

                    <article className={styles.kpiCard}>
                        <span className={styles.kpiLabel}>Credit Packs</span>
                        <p className={styles.kpiValue}>{formatCurrency(metrics.creditPackRevenue, metrics.currency)}</p>
                        <span className={styles.kpiMeta}>{creditShare}% of total revenue</span>
                    </article>

                    <article className={styles.kpiCard}>
                        <span className={styles.kpiLabel}>Transactions</span>
                        <p className={styles.kpiValue}>{formatCount(metrics.successfulTransactions)}</p>
                        <span className={styles.kpiMeta}>
                            of {formatCount(metrics.totalTransactions)} total · {txSuccessRate}% success
                        </span>
                    </article>
                </div>
            )}
        </section>
    );
};
