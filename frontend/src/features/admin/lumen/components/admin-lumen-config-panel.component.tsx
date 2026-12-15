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
                expectedVersion: settings.version,
            }).unwrap();
            setOverrides({});
            toast.notify('Lumen AI policy updated.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    return (
        <form onSubmit={handleSave} className={styles.panel}>
            <div className={styles.panelHeaderRow}>
                <div>
                    <h2 className={styles.panelTitle}>Lumen AI Policy Configuration</h2>
                    <p className={styles.muted}>
                        {canEditSettings
                            ? 'Manage Lumen global availability, quotas, and expiry rules directly.'
                            : 'Read-only view (requires settings:edit permission to modify).'}
                    </p>
                </div>
                {canEditSettings && (
                    <div className={styles.modalActions}>
                        <button
                            type="button"
                            onClick={() => setOverrides({})}
                            disabled={!isDirty || isSaving}
                            className={styles.secondaryButton}
                        >
                            Reset
                        </button>
                        <button type="submit" disabled={!isDirty || isSaving} className={styles.primaryButton}>
                            {isSaving ? 'Saving...' : 'Save Policy'}
                        </button>
                    </div>
                )}
            </div>

            <div className={styles.eventList}>
                <div className={styles.eventRow}>
                    <span>Lumen Global Enabled</span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={form.lumenEnabled}
                        disabled={!canEditSettings || isSaving}
                        onClick={() => setOverrides((prev) => ({ ...prev, lumenEnabled: !form.lumenEnabled }))}
                        className={`${styles.toggleBtn} ${form.lumenEnabled ? styles.toggleBtnActive : ''}`}
                    >
                        {form.lumenEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                </div>

                <div className={styles.eventRow}>
                    <span>Icebreaker Draft Generation</span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={form.lumenDraftGenerationEnabled}
                        disabled={!canEditSettings || isSaving}
                        onClick={() =>
                            setOverrides((prev) => ({
                                ...prev,
                                lumenDraftGenerationEnabled: !form.lumenDraftGenerationEnabled,
                            }))
                        }
                        className={`${styles.toggleBtn} ${form.lumenDraftGenerationEnabled ? styles.toggleBtnActive : ''}`}
                    >
                        {form.lumenDraftGenerationEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                </div>

                <label className={styles.eventRow}>
                    <span>Free User Daily Quota</span>
                    <input
                        type="number"
                        min={0}
                        max={20}
                        value={form.lumenFreeDailyQuota}
                        disabled={!canEditSettings || isSaving}
                        onChange={(e) =>
                            setOverrides((prev) => ({ ...prev, lumenFreeDailyQuota: Number(e.target.value) }))
                        }
                        className={styles.numberInput}
                    />
                </label>

                <label className={styles.eventRow}>
                    <span>Premium User Daily Quota</span>
                    <input
                        type="number"
                        min={0}
                        max={50}
                        value={form.lumenPremiumDailyQuota}
                        disabled={!canEditSettings || isSaving}
                        onChange={(e) =>
                            setOverrides((prev) => ({ ...prev, lumenPremiumDailyQuota: Number(e.target.value) }))
                        }
                        className={styles.numberInput}
                    />
                </label>

                <label className={styles.eventRow}>
                    <span>Recommendation Expiry (Hours)</span>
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
                        className={styles.numberInput}
                    />
                </label>

                <label className={styles.eventRow}>
                    <span>Max Pending Backlog</span>
                    <input
                        type="number"
                        min={1}
                        max={20}
                        value={form.lumenMaxPendingBacklog}
                        disabled={!canEditSettings || isSaving}
                        onChange={(e) =>
                            setOverrides((prev) => ({ ...prev, lumenMaxPendingBacklog: Number(e.target.value) }))
                        }
                        className={styles.numberInput}
                    />
                </label>
            </div>
        </form>
    );
};
