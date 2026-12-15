import React, { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useGetAdminRevenueMetricsQuery } from '../api/admin-dashboard.api';
import type { AdminDashboardFilterQuery, AdminDashboardTransactionType } from '../types/admin-dashboard.types';
import { formatCount, formatCurrency, formatDate, formatTimestamp } from '../utils/dashboard-formatters.util';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import styles from './admin-revenue-metrics.module.css';

interface AdminRevenueMetricsProps {
    readonly filter: AdminDashboardFilterQuery;
}

const DONUT_RADIUS = 52;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

const formatCompactCurrency = (amount: number, currency: string): string => {
    try {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency,
            notation: 'compact',
            maximumFractionDigits: 1,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString('en-US')}`;
    }
};

const formatDateLabel = (isoDate: string): string => {
    const date = new Date(`${isoDate}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
};

const formatTransactionType = (type: AdminDashboardTransactionType): string =>
    type
        .toLowerCase()
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');

export const AdminRevenueMetrics: React.FC<AdminRevenueMetricsProps> = ({ filter }) => {
    const [activeTrendIndex, setActiveTrendIndex] = useState<number | null>(null);
    const { data: response, isLoading, isFetching, isError, refetch } = useGetAdminRevenueMetricsQuery(filter);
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
                <>
                    <div className={styles.kpiGrid}>
                        <article className={styles.kpiCard}>
                            <span className={styles.kpiLabel}>Total Revenue</span>
                            <p className={styles.kpiValue}>{formatCurrency(metrics.totalRevenue, metrics.currency)}</p>
                            <span className={styles.kpiMeta}>
                                Selected range: {formatCurrency(metrics.recentRevenueInRange, metrics.currency)}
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
                            <p className={styles.kpiValue}>
                                {formatCurrency(metrics.creditPackRevenue, metrics.currency)}
                            </p>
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

                    <div className={styles.chartGrid}>
                        <article className={styles.chartCard}>
                            <div className={styles.chartHeader}>
                                <div>
                                    <h3 className={styles.chartTitle}>Revenue distribution</h3>
                                    <p className={styles.chartSubtitle}>Subscription vs. credit packs</p>
                                </div>
                            </div>
                            <div className={styles.donutLayout}>
                                <div
                                    className={styles.donutWrap}
                                    role="img"
                                    aria-label={`Revenue distribution: subscriptions ${formatCurrency(metrics.subscriptionRevenue, metrics.currency)} (${subscriptionShare}%), credit packs ${formatCurrency(metrics.creditPackRevenue, metrics.currency)} (${creditShare}%)`}
                                >
                                    <svg className={styles.donutSvg} viewBox="0 0 140 140" aria-hidden="true">
                                        <circle
                                            cx="70"
                                            cy="70"
                                            r={DONUT_RADIUS}
                                            fill="none"
                                            stroke="var(--admin-border)"
                                            strokeWidth="12"
                                        />
                                        {metrics.totalRevenue > 0 && (
                                            <>
                                                <circle
                                                    cx="70"
                                                    cy="70"
                                                    r={DONUT_RADIUS}
                                                    fill="none"
                                                    stroke="var(--admin-accent-text)"
                                                    strokeWidth="12"
                                                    strokeLinecap="butt"
                                                    strokeDasharray={`${(subscriptionShare / 100) * DONUT_CIRCUMFERENCE} ${DONUT_CIRCUMFERENCE}`}
                                                    transform="rotate(-90 70 70)"
                                                    className={styles.donutSubscriptionSegment}
                                                />
                                                {creditShare > 0 && (
                                                    <circle
                                                        cx="70"
                                                        cy="70"
                                                        r={DONUT_RADIUS}
                                                        fill="none"
                                                        stroke="#38bdf8"
                                                        strokeWidth="12"
                                                        strokeLinecap="butt"
                                                        strokeDasharray={`${(creditShare / 100) * DONUT_CIRCUMFERENCE} ${DONUT_CIRCUMFERENCE}`}
                                                        strokeDashoffset={
                                                            -((subscriptionShare / 100) * DONUT_CIRCUMFERENCE)
                                                        }
                                                        transform="rotate(-90 70 70)"
                                                        className={styles.donutCreditSegment}
                                                        style={
                                                            {
                                                                '--credit-dash-offset': `${-((subscriptionShare / 100) * DONUT_CIRCUMFERENCE)}px`,
                                                            } as CSSProperties
                                                        }
                                                    />
                                                )}
                                            </>
                                        )}
                                    </svg>
                                    <div className={styles.donutCenter}>
                                        <span className={styles.donutCenterLabel}>Total</span>
                                        <strong className={styles.donutCenterValue}>
                                            {formatCompactCurrency(metrics.totalRevenue, metrics.currency)}
                                        </strong>
                                    </div>
                                </div>
                                <div className={styles.donutLegend}>
                                    <div className={styles.legendRow}>
                                        <span className={`${styles.legendDot} ${styles.legendSubscription}`} />
                                        <span className={styles.legendName}>Subscriptions</span>
                                        <strong>{formatCurrency(metrics.subscriptionRevenue, metrics.currency)}</strong>
                                        <span className={styles.legendShare}>{subscriptionShare}%</span>
                                    </div>
                                    <div className={styles.legendRow}>
                                        <span className={`${styles.legendDot} ${styles.legendCredit}`} />
                                        <span className={styles.legendName}>Credit packs</span>
                                        <strong>{formatCurrency(metrics.creditPackRevenue, metrics.currency)}</strong>
                                        <span className={styles.legendShare}>{creditShare}%</span>
                                    </div>
                                </div>
                            </div>
                        </article>

                        <article className={styles.chartCard}>
                            <div className={styles.chartHeader}>
                                <div>
                                    <h3 className={styles.chartTitle}>Daily revenue trend</h3>
                                    <p className={styles.chartSubtitle}>Revenue by payment source</p>
                                </div>
                            </div>
                            {metrics.revenueTrend.length === 0 ? (
                                <div className={styles.chartEmpty}>No revenue activity in this range.</div>
                            ) : (
                                (() => {
                                    const trend = metrics.revenueTrend;
                                    const width = 620;
                                    const height = 220;
                                    const left = 48;
                                    const right = 12;
                                    const top = 12;
                                    const bottom = 34;
                                    const plotWidth = width - left - right;
                                    const plotHeight = height - top - bottom;
                                    const baseline = top + plotHeight;
                                    const maxRevenue = Math.max(1, ...trend.map((point) => point.totalRevenue));
                                    const activePoint = activeTrendIndex !== null ? trend[activeTrendIndex] : undefined;
                                    const points = trend.map((point, index) => ({
                                        x:
                                            left +
                                            (trend.length === 1
                                                ? plotWidth / 2
                                                : (plotWidth * index) / (trend.length - 1)),
                                        y: baseline - (point.totalRevenue / maxRevenue) * plotHeight,
                                    }));
                                    const linePath = points
                                        .map((point, index) => {
                                            if (index === 0) return `M ${point.x} ${point.y}`;
                                            const previous = points[index - 1];
                                            const middleX = (previous.x + point.x) / 2;
                                            return `C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
                                        })
                                        .join(' ');
                                    const areaPath =
                                        points.length > 0
                                            ? `${linePath} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`
                                            : '';

                                    return (
                                        <div className={styles.trendWrap}>
                                            {activePoint && (
                                                <div className={styles.trendTooltip} role="tooltip">
                                                    <strong>{formatDateLabel(activePoint.date)}</strong>
                                                    <span>
                                                        Total:{' '}
                                                        {formatCurrency(activePoint.totalRevenue, metrics.currency)}
                                                    </span>
                                                    <span>
                                                        Subscriptions:{' '}
                                                        {formatCurrency(
                                                            activePoint.subscriptionRevenue,
                                                            metrics.currency,
                                                        )}
                                                    </span>
                                                    <span>
                                                        Credit packs:{' '}
                                                        {formatCurrency(
                                                            activePoint.creditPackRevenue,
                                                            metrics.currency,
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                            <svg
                                                className={styles.trendSvg}
                                                viewBox={`0 0 ${width} ${height}`}
                                                role="img"
                                                aria-label="Daily total revenue trend line"
                                                onMouseLeave={() => setActiveTrendIndex(null)}
                                            >
                                                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                                                    const y = baseline - plotHeight * ratio;
                                                    return (
                                                        <g key={ratio}>
                                                            <line
                                                                x1={left}
                                                                x2={width - right}
                                                                y1={y}
                                                                y2={y}
                                                                stroke="var(--admin-border)"
                                                                strokeWidth="1"
                                                            />
                                                            <text
                                                                x={left - 8}
                                                                y={y + 4}
                                                                textAnchor="end"
                                                                className={styles.trendAxisLabel}
                                                            >
                                                                {formatCompactCurrency(
                                                                    maxRevenue * ratio,
                                                                    metrics.currency,
                                                                )}
                                                            </text>
                                                        </g>
                                                    );
                                                })}
                                                {areaPath && (
                                                    <path
                                                        d={areaPath}
                                                        fill="var(--admin-accent-bg)"
                                                        className={styles.trendArea}
                                                    />
                                                )}
                                                {linePath && (
                                                    <path
                                                        d={linePath}
                                                        fill="none"
                                                        stroke="var(--admin-accent-text)"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        className={styles.trendLine}
                                                    />
                                                )}
                                                {trend.map((point, index) => {
                                                    const pointPosition = points[index];
                                                    const showLabel =
                                                        trend.length <= 14 ||
                                                        index === 0 ||
                                                        index === trend.length - 1 ||
                                                        index % Math.ceil(trend.length / 6) === 0;
                                                    return (
                                                        <g
                                                            key={point.date}
                                                            tabIndex={0}
                                                            role="button"
                                                            aria-label={`${formatDateLabel(point.date)}, total ${formatCurrency(point.totalRevenue, metrics.currency)}, subscriptions ${formatCurrency(point.subscriptionRevenue, metrics.currency)}, credit packs ${formatCurrency(point.creditPackRevenue, metrics.currency)}`}
                                                            onMouseEnter={() => setActiveTrendIndex(index)}
                                                            onFocus={() => setActiveTrendIndex(index)}
                                                            onBlur={() => setActiveTrendIndex(null)}
                                                            className={styles.trendPointGroup}
                                                            style={{ animationDelay: `${Math.min(index * 45, 600)}ms` }}
                                                        >
                                                            <rect
                                                                x={pointPosition.x - 9}
                                                                y={top}
                                                                width="18"
                                                                height={plotHeight}
                                                                fill="transparent"
                                                            />
                                                            {activeTrendIndex === index && (
                                                                <line
                                                                    x1={pointPosition.x}
                                                                    x2={pointPosition.x}
                                                                    y1={top}
                                                                    y2={baseline}
                                                                    stroke="var(--admin-border-hover)"
                                                                    strokeWidth="1"
                                                                    strokeDasharray="3 4"
                                                                />
                                                            )}
                                                            <circle
                                                                cx={pointPosition.x}
                                                                cy={pointPosition.y}
                                                                r={activeTrendIndex === index ? 4.5 : 3}
                                                                fill="var(--admin-surface)"
                                                                stroke="var(--admin-accent-text)"
                                                                strokeWidth="2"
                                                                className={styles.trendPoint}
                                                            />
                                                            {showLabel && (
                                                                <text
                                                                    x={pointPosition.x}
                                                                    y={height - 10}
                                                                    textAnchor="middle"
                                                                    className={styles.trendAxisLabel}
                                                                >
                                                                    {formatDateLabel(point.date)}
                                                                </text>
                                                            )}
                                                        </g>
                                                    );
                                                })}
                                            </svg>
                                        </div>
                                    );
                                })()
                            )}
                        </article>
                    </div>

                    <article className={styles.transactionsCard}>
                        <div className={styles.transactionsHeader}>
                            <div>
                                <h3 className={styles.chartTitle}>Recent transactions</h3>
                                <p className={styles.chartSubtitle}>Latest billing activity</p>
                            </div>
                            <Link to={APP_ROUTES.ADMIN.BILLING} className={styles.viewAllLink}>
                                View all <span aria-hidden="true">→</span>
                            </Link>
                        </div>

                        {metrics.recentTransactions.length === 0 ? (
                            <div className={styles.transactionsEmpty}>No recent transactions in this range.</div>
                        ) : (
                            <div className={styles.tableScroll}>
                                <table className={styles.transactionsTable}>
                                    <thead>
                                        <tr>
                                            <th scope="col">Description</th>
                                            <th scope="col">Type</th>
                                            <th scope="col">Status</th>
                                            <th scope="col">Amount</th>
                                            <th scope="col">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {metrics.recentTransactions.map((transaction) => (
                                            <tr key={transaction.id}>
                                                <td>
                                                    <span className={styles.transactionDescription}>
                                                        {transaction.description}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={styles.typeBadge}>
                                                        {formatTransactionType(transaction.type)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span
                                                        className={`${styles.statusBadge} ${
                                                            transaction.status === 'COMPLETED'
                                                                ? styles.statusCompleted
                                                                : transaction.status === 'FAILED'
                                                                  ? styles.statusFailed
                                                                  : styles.statusPending
                                                        }`}
                                                    >
                                                        <span className={styles.statusDot} aria-hidden="true" />
                                                        {transaction.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={styles.transactionAmount}>
                                                        {formatCurrency(transaction.amount, transaction.currency)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={styles.transactionDate}>
                                                        {formatDate(transaction.createdAt)}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </article>
                </>
            )}
        </section>
    );
};
