import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useGetUserLumenFeedQuery, useToggleUserLumenMutation } from '../api/lumen.api';
import { LumenQuotaHeader } from '../components/lumen-quota-header.component';
import { LumenRecommendationCard } from '../components/lumen-recommendation-card.component';
import { LUMEN_INBOX_TABS, LUMEN_PAGINATION, LUMEN_RECOMMENDATION_STATUS } from '../constants/lumen.constants';
import type { LumenRecommendationStatus } from '../types/lumen.types';
import styles from './lumen-inbox.module.css';

export const LumenInboxPage: React.FC = () => {
    const navigate = useNavigate();
    const [activeStatus, setActiveStatus] = useState<LumenRecommendationStatus>(LUMEN_RECOMMENDATION_STATUS.PENDING);
    const [page, setPage] = useState<number>(LUMEN_PAGINATION.DEFAULT_PAGE);

    const {
        data: response,
        isLoading,
        isError,
        error,
    } = useGetUserLumenFeedQuery({
        page,
        limit: LUMEN_PAGINATION.DEFAULT_LIMIT,
        status: activeStatus,
    });

    const [toggleLumen, { isLoading: isToggling }] = useToggleUserLumenMutation();

    const feed = response?.data;
    const quota = feed?.quota;
    const items = feed?.items ?? [];
    const totalPages = feed?.totalPages ?? 1;

    const handleToggle = async (enabled: boolean) => {
        try {
            await toggleLumen({ enabled }).unwrap();
            toast.notify(enabled ? 'Lumen daily recommendations enabled.' : 'Lumen recommendations paused.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    const handleTabChange = (status: LumenRecommendationStatus) => {
        setActiveStatus(status);
        setPage(LUMEN_PAGINATION.DEFAULT_PAGE);
    };

    return (
        <div className={styles.container}>
            <LumenQuotaHeader quota={quota} isToggling={isToggling} onToggle={handleToggle} />

            {quota && !quota.lumenEnabled && (
                <div className={styles.noticeBanner}>
                    Lumen is currently paused. Turn the switch back on anytime to resume daily curated recommendations.
                </div>
            )}

            <nav className={styles.tabs} aria-label="Recommendation status filter">
                {LUMEN_INBOX_TABS.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleTabChange(tab.key)}
                        className={`${styles.tabButton} ${activeStatus === tab.key ? styles.tabActive : ''}`}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            {isLoading && <div className={styles.stateBox}>Loading Lumen recommendations...</div>}
            {isError && <div className={styles.errorBox}>{getErrorMessage(error)}</div>}

            {!isLoading && !isError && items.length === 0 && (
                <div className={styles.stateBox}>No recommendations in this category yet.</div>
            )}

            {!isLoading && !isError && items.length > 0 && (
                <div className={styles.list}>
                    {items.map((item) => (
                        <LumenRecommendationCard
                            key={item.id}
                            recommendation={item}
                            onOpenDetail={(id) => navigate(APP_ROUTES.APP.LUMEN_DETAIL(id))}
                        />
                    ))}
                </div>
            )}

            {totalPages > 1 && (
                <div className={styles.pagination}>
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className={styles.pageButton}
                    >
                        Previous
                    </button>
                    <span className={styles.pageInfo}>
                        Page {page} of {totalPages}
                    </span>
                    <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className={styles.pageButton}
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
};
