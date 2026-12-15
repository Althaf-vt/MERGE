import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { useGetAdminLumenAnalyticsQuery } from '../api/admin-lumen.api';
import { AdminLumenActivityTable } from '../components/admin-lumen-activity-table.component';
import { AdminLumenAnalytics } from '../components/admin-lumen-analytics.component';
import { AdminLumenConfigPanel } from '../components/admin-lumen-config-panel.component';
import { AdminLumenRecommendationsTable } from '../components/admin-lumen-recommendations-table.component';
import { AdminLumenTriggerModal } from '../components/admin-lumen-trigger-modal.component';
import { ADMIN_LUMEN_TABS, type AdminLumenTabKey } from '../constants/admin-lumen.constants';
import type { AdminTriggerLumenResponseDto } from '../types/admin-lumen.types';
import styles from './admin-lumen-management.module.css';

export const AdminLumenManagementPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<AdminLumenTabKey>('ANALYTICS');
    const [isTriggerOpen, setIsTriggerOpen] = useState(false);
    const [lastTriggerNotice, setLastTriggerNotice] = useState<{
        userId: string;
        recommendationId: string | null;
    } | null>(null);

    const { data: analyticsResponse, isLoading, isError, error } = useGetAdminLumenAnalyticsQuery();

    useEffect(() => {
        if (!lastTriggerNotice) return;
        const timer = window.setTimeout(() => {
            setLastTriggerNotice(null);
        }, 5000);
        return () => window.clearTimeout(timer);
    }, [lastTriggerNotice]);

    return (
        <AdminPageTransition className={styles.container}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.title}>Lumen AI Concierge</h1>
                    <p className={styles.subtitle}>
                        Read-only observability for Lumen recommendations, activity events, and policy settings.
                    </p>
                </div>
                <button type="button" onClick={() => setIsTriggerOpen(true)} className={styles.triggerButton}>
                    Manual Trigger
                </button>
            </header>

            {lastTriggerNotice && (
                <div className={styles.successBanner} role="status">
                    <span>
                        Generated recommendation{' '}
                        {lastTriggerNotice.recommendationId ? (
                            <strong>{lastTriggerNotice.recommendationId}</strong>
                        ) : (
                            'successfully'
                        )}{' '}
                        for user <strong>{lastTriggerNotice.userId}</strong>.
                    </span>
                    <button
                        type="button"
                        onClick={() => setLastTriggerNotice(null)}
                        className={styles.dismissBtn}
                        aria-label="Dismiss notification"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <nav className={styles.tabs} aria-label="Admin Lumen sections">
                {ADMIN_LUMEN_TABS.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`${styles.tabButton} ${activeTab === tab.key ? styles.tabActive : ''}`}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
            >
                {activeTab === 'ANALYTICS' && (
                    <AdminLumenAnalytics
                        analytics={analyticsResponse?.data}
                        isLoading={isLoading}
                        isError={isError}
                        error={error}
                    />
                )}
                {activeTab === 'RECOMMENDATIONS' && <AdminLumenRecommendationsTable />}
                {activeTab === 'ACTIVITY' && <AdminLumenActivityTable />}
                {activeTab === 'CONFIG' && <AdminLumenConfigPanel />}
            </motion.div>

            <AdminLumenTriggerModal
                isOpen={isTriggerOpen}
                onClose={() => setIsTriggerOpen(false)}
                onTriggeredSuccess={(result: AdminTriggerLumenResponseDto, targetUserId: string) =>
                    setLastTriggerNotice({
                        userId: targetUserId,
                        recommendationId: result.recommendationId,
                    })
                }
            />
        </AdminPageTransition>
    );
};
