import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateSupportSettingsMutation } from '../api/admin-settings.api';
import {
    ADMIN_SETTINGS_BOUNDS,
    SUPPORT_PRIORITY_META,
    SUPPORT_PRIORITY_ORDER,
} from '../constants/admin-settings.constants';
import type { SupportSettingsDto } from '../types/admin-settings.types';
import {
    formatSlaDuration,
    getSettingsErrorMessage,
    isSettingsConflictError,
} from '../utils/admin-settings-format.util';
import { supportSettingsSchema } from '../utils/admin-settings.schemas';
import styles from './settings-shared.module.css';

export interface SupportSettingsFormProps {
    initialValues: SupportSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: string) => void;
}

export const SupportSettingsForm: React.FC<SupportSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateSupport, { isLoading }] = useUpdateSupportSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isDirty },
    } = useForm<SupportSettingsDto>({
        resolver: zodResolver(supportSettingsSchema),
        defaultValues: initialValues,
    });

    const watchedSlaDefaults = useWatch({ control, name: 'supportSlaDefaults' });
    const isReadOnly = !canEdit || isLoading;

    const onSubmit = async (values: SupportSettingsDto) => {
        if (!canEdit) return;
        setServerError(null);
        try {
            const response = await updateSupport({
                ...values,
                expectedRevision,
            }).unwrap();
            if (response.data) {
                reset(response.data.support);
                onSaveSuccess('Support & SLA', response.data.version);
            }
        } catch (err: unknown) {
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update Support & SLA settings.'));
        }
    };

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>Support & SLA</h2>
                    <p className={styles.sectionSubtitle}>
                        Configure agent ticket concurrency caps, priority response/resolution SLA targets, and lifecycle
                        auto-close windows.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Queue Capacity & Lifecycle Automation</h3>
                <div className={styles.gridTwoCol}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="supportMaxActiveTicketsPerAdmin" className={styles.label}>
                            Max Active Tickets Per Admin <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="supportMaxActiveTicketsPerAdmin"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('supportMaxActiveTicketsPerAdmin', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MAX} active tickets
                        </span>
                        {errors.supportMaxActiveTicketsPerAdmin && (
                            <span className={styles.fieldError}>{errors.supportMaxActiveTicketsPerAdmin.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="supportWaitingForUserAutoResolveDays" className={styles.label}>
                            Auto-Resolve Inactive User Tickets (Days) <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="supportWaitingForUserAutoResolveDays"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('supportWaitingForUserAutoResolveDays', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MAX} days
                        </span>
                        {errors.supportWaitingForUserAutoResolveDays && (
                            <span className={styles.fieldError}>
                                {errors.supportWaitingForUserAutoResolveDays.message}
                            </span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="supportResolvedAutoCloseDays" className={styles.label}>
                            Auto-Close Resolved Tickets (Days) <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="supportResolvedAutoCloseDays"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('supportResolvedAutoCloseDays', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MAX} days
                        </span>
                        {errors.supportResolvedAutoCloseDays && (
                            <span className={styles.fieldError}>{errors.supportResolvedAutoCloseDays.message}</span>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Priority SLA Defaults (Minutes)</h3>
                <div className={styles.slaTable}>
                    {SUPPORT_PRIORITY_ORDER.map((priority) => {
                        const meta = SUPPORT_PRIORITY_META[priority];
                        const priorityErrors = errors.supportSlaDefaults?.[priority];
                        const liveWindow = watchedSlaDefaults?.[priority];

                        return (
                            <div key={priority} className={styles.slaRow}>
                                <div className={styles.toggleMeta}>
                                    <span className={styles.slaBadge}>{meta.label}</span>
                                    <span className={styles.helperText}>{meta.hint}</span>
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor={`sla-${priority}-firstResponse`} className={styles.label}>
                                        First Response (m) <span className={styles.required}>*</span>
                                    </label>
                                    <input
                                        id={`sla-${priority}-firstResponse`}
                                        type="number"
                                        min={ADMIN_SETTINGS_BOUNDS.SLA_MINUTES_MIN}
                                        className={styles.input}
                                        disabled={isReadOnly}
                                        {...register(`supportSlaDefaults.${priority}.firstResponseMinutes`, {
                                            valueAsNumber: true,
                                        })}
                                    />
                                    {priorityErrors?.firstResponseMinutes && (
                                        <span className={styles.fieldError}>
                                            {priorityErrors.firstResponseMinutes.message}
                                        </span>
                                    )}
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor={`sla-${priority}-resolution`} className={styles.label}>
                                        Resolution (m) <span className={styles.required}>*</span>
                                    </label>
                                    <input
                                        id={`sla-${priority}-resolution`}
                                        type="number"
                                        min={ADMIN_SETTINGS_BOUNDS.SLA_MINUTES_MIN}
                                        className={styles.input}
                                        disabled={isReadOnly}
                                        {...register(`supportSlaDefaults.${priority}.resolutionMinutes`, {
                                            valueAsNumber: true,
                                        })}
                                    />
                                    {priorityErrors?.resolutionMinutes && (
                                        <span className={styles.fieldError}>
                                            {priorityErrors.resolutionMinutes.message}
                                        </span>
                                    )}
                                </div>

                                <div className={styles.slaDurationHint}>
                                    {formatSlaDuration(liveWindow?.firstResponseMinutes ?? 0)} /{' '}
                                    {formatSlaDuration(liveWindow?.resolutionMinutes ?? 0)}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in Support & SLA'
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
                        {isLoading ? 'Saving...' : 'Save Support Settings'}
                    </button>
                </div>
            </div>
        </form>
    );
};
