import React, { useState } from 'react';
import { useGetUserActivityQuery } from '../api/admin-users.api';
import type { UserActivityCategory } from '../types/admin-users.types';
import styles from './user-activity-card.module.css';

interface UserActivityCardProps {
    userId: string;
}

const ACTIVITY_CATEGORIES: UserActivityCategory[] = [
    'ALL',
    'BILLING',
    'REPORTS',
    'SUPPORT',
    'MODERATION',
    'VERIFICATION',
];

const ACTIVITY_PAGE_LIMIT = 15;

export const UserActivityCard: React.FC<UserActivityCardProps> = ({ userId }) => {
    const [category, setCategory] = useState<UserActivityCategory>('ALL');
    const [page, setPage] = useState(1);

    const { data, isLoading, isFetching, isError } = useGetUserActivityQuery({
        userId,
        page,
        limit: ACTIVITY_PAGE_LIMIT,
        category,
    });

    const activity = data?.data;
    const items = activity?.items ?? [];
    const total = activity?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / ACTIVITY_PAGE_LIMIT));

    const handleCategoryChange = (nextCategory: UserActivityCategory) => {
        setCategory(nextCategory);
        setPage(1);
    };

    return (
        <div className={styles.card}>
            <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>User Activity &amp; Audit Log</h2>
                {activity?.billingSummary && (
                    <div className={styles.billingPill}>
                        <span>
                            PLAN:{' '}
                            {activity.billingSummary.subscriptionStatus
                                ? `${activity.billingSummary.planId ?? 'ACTIVE'} (${activity.billingSummary.subscriptionStatus})`
                                : 'NONE'}
                        </span>
                        <span className={styles.billingDivider}>|</span>
                        <span>CREDITS: {activity.billingSummary.creditBalance}</span>
                    </div>
                )}
            </div>

            <div className={styles.filterRow}>
                {ACTIVITY_CATEGORIES.map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => handleCategoryChange(tab)}
                        className={`${styles.filterBtn} ${category === tab ? styles.filterBtnActive : ''}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {isLoading ? (
                <div className={styles.stateText}>LOADING USER AUDIT TRAIL...</div>
            ) : isError ? (
                <div className={styles.stateText}>UNABLE TO LOAD USER ACTIVITY LOG.</div>
            ) : items.length === 0 ? (
                <div className={styles.stateText}>
                    {category === 'ALL'
                        ? 'NO ESSENTIAL USER ACTIVITY RECORDED.'
                        : `NO ${category} ACTIVITY RECORDED FOR THIS USER.`}
                </div>
            ) : (
                <div className={styles.feed} style={{ opacity: isFetching ? 0.65 : 1 }}>
                    {items.map((item) => (
                        <div key={item.id} className={styles.item}>
                            <div className={styles.itemTop}>
                                <div className={styles.itemTitleGroup}>
                                    <span className={styles.categoryTag}>{item.category}</span>
                                    <span className={styles.itemTitle}>{item.title}</span>
                                    {item.environment === 'TEST' && <span className={styles.testTag}>TEST</span>}
                                </div>
                                <span className={styles.statusTag}>{item.status}</span>
                            </div>
                            <p className={styles.itemSummary}>{item.summary}</p>
                            <div className={styles.itemMeta}>
                                <span>{item.referenceCode ? `REF: ${item.referenceCode}` : '—'}</span>
                                <span>{new Date(item.createdAt).toLocaleString()}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {total > ACTIVITY_PAGE_LIMIT && (
                <div className={styles.pagination}>
                    <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page <= 1 || isFetching}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                        ← PREV
                    </button>
                    <span>
                        PAGE {page} OF {totalPages} ({total} EVENTS)
                    </span>
                    <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page >= totalPages || isFetching}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                        NEXT →
                    </button>
                </div>
            )}
        </div>
    );
};
