import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateModerationSettingsMutation } from '../api/admin-settings.api';
import { ADMIN_SETTINGS_BOUNDS } from '../constants/admin-settings.constants';
import type { ModerationSettingsDto } from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { moderationSettingsSchema } from '../utils/admin-settings.schemas';
import { SettingsConfirmationModal } from './settings-confirmation-modal.component';
import styles from './settings-shared.module.css';

export interface ModerationSettingsFormProps {
    initialValues: ModerationSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: string) => void;
}

const getThresholdBadgeMeta = (value: number): { label: string; className: string } => {
    if (!Number.isFinite(value)) {
        return { label: '— Cutoff', className: styles.thresholdBadgeBalanced };
    }
    const percent = Math.round(value * 100);
    if (value <= 0.65) {
        return { label: `${percent}% · Strict`, className: styles.thresholdBadgeStrict };
    }
    if (value <= 0.8) {
        return { label: `${percent}% · Balanced`, className: styles.thresholdBadgeBalanced };
    }
    return { label: `${percent}% · Lenient`, className: styles.thresholdBadgeLenient };
};

export const ModerationSettingsForm: React.FC<ModerationSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateModeration, { isLoading }] = useUpdateModerationSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);
    const [pendingConfirmValues, setPendingConfirmValues] = useState<ModerationSettingsDto | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        control,
        formState: { errors, isDirty },
    } = useForm<ModerationSettingsDto>({
        resolver: zodResolver(moderationSettingsSchema),
        defaultValues: initialValues,
    });

    const [sentinelEnabled, toxicityThreshold] = useWatch({
        control,
        name: ['sentinelEnabled', 'toxicityThreshold'],
    });
    const isReadOnly = !canEdit || isLoading;
    const badgeMeta = getThresholdBadgeMeta(toxicityThreshold);

    const persistModerationSettings = async (values: ModerationSettingsDto) => {
        setServerError(null);
        try {
            const response = await updateModeration({
                ...values,
                expectedRevision,
            }).unwrap();
            setPendingConfirmValues(null);
            if (response.data) {
                reset(response.data.moderation);
                onSaveSuccess('Content Moderation', response.data.version);
            }
        } catch (err: unknown) {
            setPendingConfirmValues(null);
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update Content Moderation settings.'));
        }
    };

    const onSubmit = (values: ModerationSettingsDto) => {
        if (!canEdit) return;
        if (initialValues.sentinelEnabled && !values.sentinelEnabled) {
            setPendingConfirmValues(values);
            return;
        }
        void persistModerationSettings(values);
    };

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>Content Moderation</h2>
                    <p className={styles.sectionSubtitle}>
                        Manage Sentinel automated safety screening and calibrate toxicity flagging thresholds.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={`${styles.dividerGroup} ${!sentinelEnabled ? styles.maintenanceGroupActive : ''}`}>
                <h3 className={styles.groupTitle}>Sentinel AI Screening</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Sentinel Moderation</span>
                        <span className={styles.toggleDesc}>
                            Automatically evaluates user text content and profile prompts against toxicity rules.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('sentinelEnabled')}
                    />
                </label>

                {!sentinelEnabled && (
                    <div className={styles.warningBanner}>
                        Sentinel AI screening is disabled in this draft. Safety flagging will rely solely on user
                        reports.
                    </div>
                )}

                <div className={styles.fieldGroup}>
                    <div className={styles.labelRow}>
                        <label htmlFor="toxicityThreshold" className={styles.label}>
                            Toxicity Flagging Threshold <span className={styles.required}>*</span>
                        </label>
                        <span className={`${styles.thresholdBadge} ${badgeMeta.className}`}>{badgeMeta.label}</span>
                    </div>

                    <div className={styles.thresholdRow}>
                        <input
                            aria-label="Toxicity threshold slider"
                            type="range"
                            min={ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX}
                            step={0.01}
                            className={styles.rangeInput}
                            disabled={isReadOnly}
                            value={Number.isFinite(toxicityThreshold) ? toxicityThreshold : 0.7}
                            onChange={(e) =>
                                setValue('toxicityThreshold', Number(e.target.value), {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                })
                            }
                        />
                        <input
                            id="toxicityThreshold"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX}
                            step={0.01}
                            style={{ width: '96px' }}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('toxicityThreshold', { valueAsNumber: true })}
                        />
                    </div>
                    <span className={styles.helperText}>
                        Lower scores flag more strictly ({ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN.toFixed(2)} –{' '}
                        {ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX.toFixed(2)}).
                    </span>
                    {errors.toxicityThreshold && (
                        <span className={styles.fieldError}>{errors.toxicityThreshold.message}</span>
                    )}
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in Content Moderation'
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
                        {isLoading ? 'Saving...' : 'Save Moderation Settings'}
                    </button>
                </div>
            </div>

            <SettingsConfirmationModal
                isOpen={pendingConfirmValues !== null}
                title="Disable Sentinel AI Moderation?"
                warningMessage="Disabling Sentinel AI pauses automated toxicity detection across user-generated messages and prompts."
                impactBullets={[
                    'Automated screening will not block or flag abusive content in real time.',
                    'Moderators will rely exclusively on manual user reports until re-enabled.',
                ]}
                confirmLabel="Disable Sentinel"
                isConfirming={isLoading}
                variant="danger"
                onCancel={() => setPendingConfirmValues(null)}
                onConfirm={() => {
                    if (pendingConfirmValues) {
                        void persistModerationSettings(pendingConfirmValues);
                    }
                }}
            />
        </form>
    );
};
