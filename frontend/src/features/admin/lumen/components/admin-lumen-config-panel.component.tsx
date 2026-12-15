import React from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { useGetAdminSystemSettingsQuery } from '../../settings/api/admin-settings.api';
import styles from './admin-lumen-analytics.module.css';

export const AdminLumenConfigPanel: React.FC = () => {
    const { data: response, isLoading, isError, error } = useGetAdminSystemSettingsQuery();
    const ai = response?.data?.aiFeatures;

    if (isLoading) {
        return <div className={styles.stateBox}>Loading Lumen AI policy configuration...</div>;
    }

    if (isError) {
        return <div className={styles.errorBox}>{getErrorMessage(error)}</div>;
    }

    if (!ai) {
        return <div className={styles.stateBox}>AI policy configuration unavailable.</div>;
    }

    const rows = [
        { label: 'Lumen Global Enabled', value: ai.lumenEnabled ? 'Enabled' : 'Disabled' },
        { label: 'Icebreaker Draft Generation', value: ai.lumenDraftGenerationEnabled ? 'Enabled' : 'Disabled' },
        { label: 'Free User Daily Quota', value: ai.lumenFreeDailyQuota },
        { label: 'Premium User Daily Quota', value: ai.lumenPremiumDailyQuota },
        { label: 'Recommendation Expiry (Hours)', value: ai.lumenRecommendationExpiryHours },
        { label: 'Max Pending Backlog', value: ai.lumenMaxPendingBacklog },
    ];

    return (
        <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Lumen AI Policy (Read-Only)</h2>
            <p className={styles.muted}>
                Active policy values are governed centrally in{' '}
                <Link to={APP_ROUTES.ADMIN.SETTINGS} className={styles.configLink}>
                    Admin System Settings
                </Link>
                .
            </p>
            <ul className={styles.eventList}>
                {rows.map((row) => (
                    <li key={row.label} className={styles.eventRow}>
                        <span>{row.label}</span>
                        <strong>{row.value}</strong>
                    </li>
                ))}
            </ul>
        </section>
    );
};
