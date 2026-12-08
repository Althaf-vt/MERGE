import React from 'react';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { useGetOwnAdminAccountQuery } from '../api/admin-account.api';
import { ActiveSessionsCard } from '../components/active-sessions-card.component';
import { PasswordSecurityCard } from '../components/password-security-card.component';
import { ProfileAvatarCard } from '../components/profile-avatar-card.component';
import { SupportDutyCard } from '../components/support-duty-card.component';
import styles from './admin-account.module.css';

export const AdminAccountPage: React.FC = () => {
    const { data: accountResponse, isLoading, isFetching, isError, error, refetch } = useGetOwnAdminAccountQuery();

    const profile = accountResponse?.data;

    return (
        <AdminPageTransition>
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.titleArea}>
                        <h1 className={styles.title}>Account & Security</h1>
                        <p className={styles.subtitle}>
                            Manage your administrator profile, avatar, support queue duty, password, and active sessions
                        </p>
                    </div>

                    <button
                        type="button"
                        className={styles.refreshBtn}
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >
                        {isFetching ? 'Refreshing...' : 'Refresh'}
                    </button>
                </header>

                {isLoading ? (
                    <div className={styles.stateCard}>Loading administrator account...</div>
                ) : isError || !profile ? (
                    <div className={styles.stateCard}>
                        <span>{getErrorMessage(error, 'Failed to load administrator account details.')}</span>
                        <button type="button" className={styles.refreshBtn} onClick={() => void refetch()}>
                            Retry
                        </button>
                    </div>
                ) : (
                    <div className={styles.gridLayout}>
                        <div className={styles.column}>
                            <ProfileAvatarCard profile={profile} />
                            <SupportDutyCard profile={profile} />
                        </div>
                        <div className={styles.column}>
                            <PasswordSecurityCard />
                            <ActiveSessionsCard />
                        </div>
                    </div>
                )}
            </div>
        </AdminPageTransition>
    );
};
