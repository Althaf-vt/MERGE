import React, { useState } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { toast } from '../../../../shared/utils/toast.util';
import {
    useGetAdminSystemSettingsQuery,
    useUpdateAiFeaturesSettingsMutation,
} from '../../settings/api/admin-settings.api';
import styles from './admin-lumen-analytics.module.css';

interface LumenPolicyFormState {
    lumenEnabled: boolean;
    lumenDraftGenerationEnabled: boolean;
    lumenFreeDailyQuota: number;
    lumenPremiumDailyQuota: number;
    lumenRecommendationExpiryHours: number;
    lumenMaxPendingBacklog: number;
}

export const AdminLumenConfigPanel: React.FC = () => {
    const { admin } = useAppSelector((state) => state.adminAuth);
    const canEditSettings =
        admin?.role === ADMIN_ROLES.SUPER_ADMIN ||
        Boolean(admin?.permissions?.includes(ADMIN_PERMISSIONS.SETTINGS_EDIT));

    const { data: response, isLoading, isError, error } = useGetAdminSystemSettingsQuery();
    const [updateAiFeatures, { isLoading: isSaving }] = useUpdateAiFeaturesSettingsMutation();

    const settings = response?.data;
    const ai = settings?.aiFeatures;

    const [overrides, setOverrides] = useState<Partial<LumenPolicyFormState>>({});

    if (isLoading) {
        return <div className={styles.stateBox}>Loading Lumen AI policy configuration...</div>;
    }

    if (isError) {
        return <div className={styles.errorBox}>{getErrorMessage(error)}</div>;
    }

    if (!settings || !ai) {
        return <div className={styles.stateBox}>AI policy configuration unavailable.</div>;
    }

    const form: LumenPolicyFormState = {
        lumenEnabled: overrides.lumenEnabled ?? ai.lumenEnabled,
        lumenDraftGenerationEnabled: overrides.lumenDraftGenerationEnabled ?? ai.lumenDraftGenerationEnabled,
        lumenFreeDailyQuota: overrides.lumenFreeDailyQuota ?? ai.lumenFreeDailyQuota,
        lumenPremiumDailyQuota: overrides.lumenPremiumDailyQuota ?? ai.lumenPremiumDailyQuota,
        lumenRecommendationExpiryHours: overrides.lumenRecommendationExpiryHours ?? ai.lumenRecommendationExpiryHours,
        lumenMaxPendingBacklog: overrides.lumenMaxPendingBacklog ?? ai.lumenMaxPendingBacklog,
    };

    const isDirty =
        form.lumenEnabled !== ai.lumenEnabled ||
        form.lumenDraftGenerationEnabled !== ai.lumenDraftGenerationEnabled ||
        form.lumenFreeDailyQuota !== ai.lumenFreeDailyQuota ||
        form.lumenPremiumDailyQuota !== ai.lumenPremiumDailyQuota ||
        form.lumenRecommendationExpiryHours !== ai.lumenRecommendationExpiryHours ||
        form.lumenMaxPendingBacklog !== ai.lumenMaxPendingBacklog;

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canEditSettings) return;
        try {
            await updateAiFeatures({
                ...ai,
                ...form,
                expectedRevision: settings.revision,
            }).unwrap();
            setOverrides({});
            toast.notify('Lumen AI policy updated.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    return (
        <form onSubmit={handleSave} className={styles.sectionForm}>
            <div className={styles.dividerGroup}>
                <h2 className={styles.groupTitle}>Feature Switches</h2>

                <div className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Lumen AI Engine</span>
                        <span className={styles.toggleDesc}>
                            Controls automated compatibility recommendations and daily match curation platform-wide.
                        </span>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={form.lumenEnabled}
                        aria-label="Enable Lumen AI Engine"
                        disabled={!canEditSettings || isSaving}
                        onClick={() => setOverrides((prev) => ({ ...prev, lumenEnabled: !form.lumenEnabled }))}
                        className={`${styles.switchTrack} ${form.lumenEnabled ? styles.switchTrackOn : ''}`}
                    >
                        <span className={styles.switchThumb} />
                    </button>
                </div>

                <div className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Icebreaker Draft Generation</span>
                        <span className={styles.toggleDesc}>
                            Pre-generates personalized opening messages for each curated Lumen recommendation.
                        </span>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={form.lumenDraftGenerationEnabled}
                        aria-label="Enable Icebreaker Draft Generation"
                        disabled={!canEditSettings || isSaving}
                        onClick={() =>
                            setOverrides((prev) => ({
                                ...prev,
                                lumenDraftGenerationEnabled: !form.lumenDraftGenerationEnabled,
                            }))
                        }
                        className={`${styles.switchTrack} ${form.lumenDraftGenerationEnabled ? styles.switchTrackOn : ''}`}
                    >
                        <span className={styles.switchThumb} />
                    </button>
                </div>
            </div>

            <div className={styles.dividerGroup}>
                <h2 className={styles.groupTitle}>Quotas &amp; Lifecycle Limits</h2>

                <div className={styles.gridTwoCol}>
                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Free User Daily Quota</span>
                        <input
                            type="number"
                            min={0}
                            max={20}
                            value={form.lumenFreeDailyQuota}
                            disabled={!canEditSettings || isSaving}
                            onChange={(e) =>
                                setOverrides((prev) => ({ ...prev, lumenFreeDailyQuota: Number(e.target.value) }))
                            }
                            className={styles.input}
                        />
                        <span className={styles.helperText}>Daily curated matches generated for free-tier users.</span>
                    </label>

                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Premium User Daily Quota</span>
                        <input
                            type="number"
                            min={0}
                            max={50}
                            value={form.lumenPremiumDailyQuota}
                            disabled={!canEditSettings || isSaving}
                            onChange={(e) =>
                                setOverrides((prev) => ({ ...prev, lumenPremiumDailyQuota: Number(e.target.value) }))
                            }
                            className={styles.input}
                        />
                        <span className={styles.helperText}>
                            Daily curated matches generated for active subscribers.
                        </span>
                    </label>

                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Recommendation Expiry (Hours)</span>
                        <input
                            type="number"
                            min={1}
                            max={168}
                            value={form.lumenRecommendationExpiryHours}
                            disabled={!canEditSettings || isSaving}
                            onChange={(e) =>
                                setOverrides((prev) => ({
                                    ...prev,
                                    lumenRecommendationExpiryHours: Number(e.target.value),
                                }))
                            }
                            className={styles.input}
                        />
                        <span className={styles.helperText}>
                            Hours before an unacted recommendation expires automatically.
                        </span>
                    </label>

                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Max Pending Backlog</span>
                        <input
                            type="number"
                            min={1}
                            max={20}
                            value={form.lumenMaxPendingBacklog}
                            disabled={!canEditSettings || isSaving}
                            onChange={(e) =>
                                setOverrides((prev) => ({ ...prev, lumenMaxPendingBacklog: Number(e.target.value) }))
                            }
                            className={styles.input}
                        />
                        <span className={styles.helperText}>
                            Pauses new generation once a user reaches this pending cap.
                        </span>
                    </label>
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEditSettings
                        ? 'Read-only (requires settings:edit permission)'
                        : isDirty
                          ? 'Unsaved policy changes'
                          : 'All changes saved'}
                </span>
                {canEditSettings && (
                    <div className={styles.modalActions}>
                        <button
                            type="button"
                            onClick={() => setOverrides({})}
                            disabled={!isDirty || isSaving}
                            className={styles.btnSecondary}
                        >
                            Discard
                        </button>
                        <button type="submit" disabled={!isDirty || isSaving} className={styles.btnPrimary}>
                            {isSaving ? 'Saving...' : 'Save Policy'}
                        </button>
                    </div>
                )}
            </div>
        </form>
    );
};
