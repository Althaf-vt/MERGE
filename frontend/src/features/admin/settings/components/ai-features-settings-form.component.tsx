import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateAiFeaturesSettingsMutation } from '../api/admin-settings.api';
import { ADMIN_SETTINGS_BOUNDS } from '../constants/admin-settings.constants';
import type { AiFeaturesSettingsDto } from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { aiFeaturesSettingsSchema } from '../utils/admin-settings.schemas';
import { SettingsConfirmationModal } from './settings-confirmation-modal.component';
import styles from './settings-shared.module.css';

export interface AiFeaturesSettingsFormProps {
    initialValues: AiFeaturesSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: string) => void;
}

const buildAiImpactBullets = (initialValues: AiFeaturesSettingsDto, nextValues: AiFeaturesSettingsDto): string[] => {
    const bullets: string[] = [];
    if (initialValues.lumenEnabled && !nextValues.lumenEnabled) {
        bullets.push('Lumen curated matchmaking recommendations will be disabled for all members.');
    }
    if (initialValues.scenePartnerEnabled && !nextValues.scenePartnerEnabled) {
        bullets.push('Scene Partner AI rehearsal sessions will be disabled platform-wide.');
    }
    return bullets;
};

export const AiFeaturesSettingsForm: React.FC<AiFeaturesSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateAiFeatures, { isLoading }] = useUpdateAiFeaturesSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);
    const [pendingConfirmValues, setPendingConfirmValues] = useState<AiFeaturesSettingsDto | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isDirty },
    } = useForm<AiFeaturesSettingsDto>({
        resolver: zodResolver(aiFeaturesSettingsSchema),
        defaultValues: initialValues,
    });

    const [lumenEnabled, scenePartnerEnabled] = useWatch({
        control,
        name: ['lumenEnabled', 'scenePartnerEnabled'],
    });
    const isReadOnly = !canEdit || isLoading;

    const persistAiSettings = async (values: AiFeaturesSettingsDto) => {
        setServerError(null);
        try {
            const response = await updateAiFeatures({
                ...values,
                expectedRevision,
            }).unwrap();
            setPendingConfirmValues(null);
            if (response.data) {
                reset(response.data.aiFeatures);
                onSaveSuccess('AI Features', response.data.version);
            }
        } catch (err: unknown) {
            setPendingConfirmValues(null);
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update AI Features settings.'));
        }
    };

    const onSubmit = (values: AiFeaturesSettingsDto) => {
        if (!canEdit) return;
        const impactBullets = buildAiImpactBullets(initialValues, values);
        if (impactBullets.length > 0) {
            setPendingConfirmValues(values);
            return;
        }
        void persistAiSettings(values);
    };

    const confirmBullets = pendingConfirmValues ? buildAiImpactBullets(initialValues, pendingConfirmValues) : [];

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>AI Features</h2>
                    <p className={styles.sectionSubtitle}>
                        Configure Lumen matchmaking quotas, expiration windows, and Scene Partner conversational
                        rehearsal policies.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Lumen Matchmaking</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Lumen AI Engine</span>
                        <span className={styles.toggleDesc}>
                            Controls automated compatibility recommendations and daily match curation.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('lumenEnabled')}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Lumen Icebreaker Drafts</span>
                        <span className={styles.toggleDesc}>
                            Allows Lumen to generate personalized opening message suggestions for curated matches.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly || !lumenEnabled}
                        {...register('lumenDraftGenerationEnabled')}
                    />
                </label>

                <div className={styles.gridTwoCol}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="lumenFreeDailyQuota" className={styles.label}>
                            Free Tier Daily Quota <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="lumenFreeDailyQuota"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('lumenFreeDailyQuota', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MAX} matches/day
                        </span>
                        {errors.lumenFreeDailyQuota && (
                            <span className={styles.fieldError}>{errors.lumenFreeDailyQuota.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="lumenPremiumDailyQuota" className={styles.label}>
                            Premium Tier Daily Quota <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="lumenPremiumDailyQuota"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('lumenPremiumDailyQuota', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MAX} (must be &ge; Free quota)
                        </span>
                        {errors.lumenPremiumDailyQuota && (
                            <span className={styles.fieldError}>{errors.lumenPremiumDailyQuota.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="lumenRecommendationExpiryHours" className={styles.label}>
                            Recommendation Expiry (Hours) <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="lumenRecommendationExpiryHours"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('lumenRecommendationExpiryHours', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MAX} hours
                        </span>
                        {errors.lumenRecommendationExpiryHours && (
                            <span className={styles.fieldError}>{errors.lumenRecommendationExpiryHours.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="lumenMaxPendingBacklog" className={styles.label}>
                            Max Pending Backlog <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="lumenMaxPendingBacklog"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.LUMEN_BACKLOG_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.LUMEN_BACKLOG_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('lumenMaxPendingBacklog', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.LUMEN_BACKLOG_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.LUMEN_BACKLOG_MAX} pending items
                        </span>
                        {errors.lumenMaxPendingBacklog && (
                            <span className={styles.fieldError}>{errors.lumenMaxPendingBacklog.message}</span>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Scene Partner Simulation</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Scene Partner</span>
                        <span className={styles.toggleDesc}>
                            Master toggle for interactive AI conversation rehearsal scenarios.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('scenePartnerEnabled')}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Live Coaching Tips</span>
                        <span className={styles.toggleDesc}>
                            Allows inline AI communication guidance during rehearsal sessions.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly || !scenePartnerEnabled}
                        {...register('coachingModeEnabled')}
                    />
                </label>

                <div className={styles.gridTwoCol}>
                    <label className={styles.toggleRow}>
                        <div className={styles.toggleMeta}>
                            <span className={styles.toggleTitle}>Generic Simulation</span>
                            <span className={styles.toggleDesc}>Allow generic persona rehearsals.</span>
                        </div>
                        <input
                            type="checkbox"
                            className={styles.checkboxControl}
                            disabled={isReadOnly || !scenePartnerEnabled}
                            {...register('allowGenericSimulation')}
                        />
                    </label>

                    <label className={styles.toggleRow}>
                        <div className={styles.toggleMeta}>
                            <span className={styles.toggleTitle}>Match-Based Simulation</span>
                            <span className={styles.toggleDesc}>Allow rehearsals modeled on accepted matches.</span>
                        </div>
                        <input
                            type="checkbox"
                            className={styles.checkboxControl}
                            disabled={isReadOnly || !scenePartnerEnabled}
                            {...register('allowMatchBasedSimulation')}
                        />
                    </label>
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="maxSessionDurationMinutes" className={styles.label}>
                        Max Session Duration (Minutes) <span className={styles.required}>*</span>
                    </label>
                    <input
                        id="maxSessionDurationMinutes"
                        type="number"
                        min={ADMIN_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MIN}
                        max={ADMIN_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MAX}
                        className={styles.input}
                        disabled={isReadOnly}
                        {...register('maxSessionDurationMinutes', { valueAsNumber: true })}
                    />
                    <span className={styles.helperText}>
                        Allowed range: {ADMIN_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MIN}–
                        {ADMIN_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MAX} minutes
                    </span>
                    {errors.maxSessionDurationMinutes && (
                        <span className={styles.fieldError}>{errors.maxSessionDurationMinutes.message}</span>
                    )}
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in AI Features'
                          : 'All changes saved'}
                </span>

                <div className={styles.actionRow}>
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        disabled={!isDirty || isReadOnly}
                        onClick={() => {
                            setServerError(null);
                            reset(initialValues);
                        }}
                    >
                        Reset Changes
                    </button>
                    <button type="submit" className={styles.btnPrimary} disabled={!isDirty || isReadOnly}>
                        {isLoading ? 'Saving...' : 'Save AI Settings'}
                    </button>
                </div>
            </div>

            <SettingsConfirmationModal
                isOpen={pendingConfirmValues !== null}
                title="Disable AI Feature Module?"
                warningMessage="Disabling active AI modules will stop members from starting or receiving new AI sessions."
                impactBullets={confirmBullets}
                confirmLabel="Confirm & Apply"
                isConfirming={isLoading}
                variant="warning"
                onCancel={() => setPendingConfirmValues(null)}
                onConfirm={() => {
                    if (pendingConfirmValues) {
                        void persistAiSettings(pendingConfirmValues);
                    }
                }}
            />
        </form>
    );
};
