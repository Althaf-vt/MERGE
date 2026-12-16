import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { useGetAdminSystemSettingsQuery } from '../api/admin-settings.api';
import { AiFeaturesSettingsForm } from '../components/ai-features-settings-form.component';
import { AuthSettingsForm } from '../components/auth-settings-form.component';
import { GeneralSettingsForm } from '../components/general-settings-form.component';
import { ModerationSettingsForm } from '../components/moderation-settings-form.component';
import { MonetizationSettingsForm } from '../components/monetization-settings-form.component';
import { NotificationSettingsForm } from '../components/notification-settings-form.component';
import { SupportSettingsForm } from '../components/support-settings-form.component';
import { ADMIN_SETTINGS_TABS } from '../constants/admin-settings.constants';
import type { AdminSettingsTabId, AdminSystemSettingsResponseDto } from '../types/admin-settings.types';
import {
    formatSettingsAdminAttribution,
    formatSettingsSectionLabel,
    formatSettingsSemVer,
    formatSettingsTimestamp,
    getSettingsErrorMessage,
} from '../utils/admin-settings-format.util';
import styles from './system-settings.module.css';

const isValidSettingsTab = (tab: string | null): tab is AdminSettingsTabId => {
    return Boolean(tab && ADMIN_SETTINGS_TABS.some((item) => item.id === tab));
};

export const SystemSettingsPage: React.FC = () => {
    const admin = useAppSelector((state) => state.adminAuth.admin);
    const [searchParams, setSearchParams] = useSearchParams();
    const tabParam = searchParams.get('tab');

    const [activeTab, setActiveTab] = useState<AdminSettingsTabId>(() =>
        isValidSettingsTab(tabParam) ? tabParam : 'general',
    );
    const [reloadNonce, setReloadNonce] = useState(0);
    const [hasConflict, setHasConflict] = useState(false);
    const [saveMessage, setSaveMessage] = useState<string | null>(null);

    const isSuperAdmin = admin?.role === ADMIN_ROLES.SUPER_ADMIN;
    const canView = isSuperAdmin || Boolean(admin?.permissions?.includes(ADMIN_PERMISSIONS.SETTINGS_VIEW));
    const canEdit = isSuperAdmin || Boolean(admin?.permissions?.includes(ADMIN_PERMISSIONS.SETTINGS_EDIT));

    const {
        data: settingsResponse,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAdminSystemSettingsQuery(undefined, { skip: !canView });

    const settings = settingsResponse?.data;

    const handleSelectTab = (tabId: AdminSettingsTabId) => {
        setActiveTab(tabId);
        setSaveMessage(null);
        setSearchParams({ tab: tabId }, { replace: true });
    };

    const handleReloadLatest = async () => {
        setHasConflict(false);
        setSaveMessage(null);
        await refetch();
        setReloadNonce((prev) => prev + 1);
    };

    const handleConflictDetected = () => {
        setHasConflict(true);
        setSaveMessage(null);
    };

    const handleSaveSuccess = (sectionLabel: string, version: string) => {
        setHasConflict(false);
        setSaveMessage(`Saved ${sectionLabel} cleanly (${formatSettingsSemVer(version)}).`);
    };

    const renderActiveSectionForm = (data: AdminSystemSettingsResponseDto) => {
        const formKey = `${activeTab}-${data.revision}-${reloadNonce}`;

        switch (activeTab) {
            case 'general':
                return (
                    <GeneralSettingsForm
                        key={formKey}
                        initialValues={data.general}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
            case 'authentication':
                return (
                    <AuthSettingsForm
                        key={formKey}
                        initialValues={data.authentication}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
            case 'monetization':
                return (
                    <MonetizationSettingsForm
                        key={formKey}
                        initialValues={data.monetization}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
            case 'aiFeatures':
                return (
                    <AiFeaturesSettingsForm
                        key={formKey}
                        initialValues={data.aiFeatures}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
            case 'moderation':
                return (
                    <ModerationSettingsForm
                        key={formKey}
                        initialValues={data.moderation}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
            case 'support':
                return (
                    <SupportSettingsForm
                        key={formKey}
                        initialValues={data.support}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
            case 'notifications':
                return (
                    <NotificationSettingsForm
                        key={formKey}
                        initialValues={data.notifications}
                        expectedRevision={data.revision}
                        canEdit={canEdit}
                        onConflictDetected={handleConflictDetected}
                        onSaveSuccess={handleSaveSuccess}
                    />
                );
        }
    };

    if (!canView) {
        return (
            <AdminPageTransition>
                <div className={styles.container}>
                    <div className={styles.stateCard}>
                        <strong>Access Restricted</strong>
                        <span>Your account requires the settings:view permission to view System Settings.</span>
                    </div>
                </div>
            </AdminPageTransition>
        );
    }

    return (
        <AdminPageTransition>
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.titleArea}>
                        <h1 className={styles.title}>System Settings</h1>
                        <p className={styles.subtitle}>
                            Centralized platform policies, monetization switches, AI quotas, SLA defaults, and templates
                        </p>
                    </div>

                    {settings && (
                        <div className={styles.headerControls}>
                            <span
                                className={`${styles.metaPill} ${styles.versionPill}`}
                                title={`Revision ${settings.revision}`}
                            >
                                {formatSettingsSemVer(settings.version)}
                            </span>
                            <span className={styles.metaPill}>
                                Updated: {formatSettingsTimestamp(settings.updatedAt)}
                            </span>
                            <span className={`${styles.metaPill} ${styles.attributionPill}`}>
                                Section:{' '}
                                <span className={styles.attributionValue}>
                                    {formatSettingsSectionLabel(settings.lastUpdatedSection)}
                                </span>
                            </span>
                            <span
                                className={`${styles.metaPill} ${styles.attributionPill}`}
                                title={settings.lastUpdatedByAdminId ?? undefined}
                            >
                                Admin:{' '}
                                <span className={styles.attributionValue}>
                                    {formatSettingsAdminAttribution(settings.lastUpdatedByAdminId)}
                                </span>
                            </span>
                            <button
                                type="button"
                                className={styles.refreshBtn}
                                disabled={isFetching}
                                onClick={() => void handleReloadLatest()}
                            >
                                {isFetching ? 'Reloading...' : 'Reload'}
                            </button>
                        </div>
                    )}
                </header>

                <div className={styles.bannerStack}>
                    {!canEdit && (
                        <div className={styles.readOnlyBanner}>
                            <span>
                                View-Only Access: You hold settings:view permission only. Upgrade to settings:edit to
                                modify platform configuration.
                            </span>
                        </div>
                    )}

                    {hasConflict && (
                        <div className={styles.conflictBanner}>
                            <span>
                                Version conflict detected (HTTP 409): Settings were modified elsewhere. Reload the
                                latest snapshot before saving.
                            </span>
                            <button
                                type="button"
                                className={styles.reloadConflictBtn}
                                disabled={isFetching}
                                onClick={() => void handleReloadLatest()}
                            >
                                Reload Latest Settings
                            </button>
                        </div>
                    )}

                    {saveMessage && <div className={styles.successBanner}>{saveMessage}</div>}
                </div>

                {isLoading ? (
                    <div className={styles.stateCard}>Loading system configuration...</div>
                ) : isError || !settings ? (
                    <div className={styles.stateCard}>
                        <span>{getSettingsErrorMessage(error, 'Failed to load system settings.')}</span>
                        <button type="button" className={styles.refreshBtn} onClick={() => void handleReloadLatest()}>
                            Retry
                        </button>
                    </div>
                ) : (
                    <div className={styles.layoutGrid}>
                        <nav className={styles.navRail} aria-label="System settings sections">
                            {ADMIN_SETTINGS_TABS.map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        className={`${styles.navTab} ${isActive ? styles.navTabActive : ''}`}
                                        onClick={() => handleSelectTab(tab.id)}
                                        aria-current={isActive ? 'page' : undefined}
                                    >
                                        <span className={styles.navTabLabel}>{tab.label}</span>
                                        <span className={styles.navTabDesc}>{tab.description}</span>
                                    </button>
                                );
                            })}
                        </nav>

                        <section className={styles.panelCard}>{renderActiveSectionForm(settings)}</section>
                    </div>
                )}
            </div>
        </AdminPageTransition>
    );
};
