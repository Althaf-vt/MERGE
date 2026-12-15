import React, { useState } from 'react';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { useGetAdminLumenAnalyticsQuery } from '../api/admin-lumen.api';
import { AdminLumenActivityTable } from '../components/admin-lumen-activity-table.component';
import { AdminLumenAnalytics } from '../components/admin-lumen-analytics.component';
import { AdminLumenConfigPanel } from '../components/admin-lumen-config-panel.component';
import { AdminLumenRecommendationsTable } from '../components/admin-lumen-recommendations-table.component';
import { AdminLumenTriggerModal } from '../components/admin-lumen-trigger-modal.component';
import { ADMIN_LUMEN_TABS, type AdminLumenTabKey } from '../constants/admin-lumen.constants';
import styles from './admin-lumen-management.module.css';

export const AdminLumenManagementPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<AdminLumenTabKey>('ANALYTICS');
    const [isTriggerOpen, setIsTriggerOpen] = useState(false);

    const { data: analyticsResponse, isLoading, isError, error } = useGetAdminLumenAnalyticsQuery();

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

            <AdminLumenTriggerModal isOpen={isTriggerOpen} onClose={() => setIsTriggerOpen(false)} />
        </AdminPageTransition>
    );
};
