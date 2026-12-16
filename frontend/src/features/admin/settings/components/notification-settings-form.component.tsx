import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateNotificationSettingsMutation } from '../api/admin-settings.api';
import {
    ADMIN_SETTINGS_BOUNDS,
    NOTIFICATION_TEMPLATE_META,
    NOTIFICATION_TEMPLATE_ORDER,
} from '../constants/admin-settings.constants';
import type { NotificationSettingsDto } from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { notificationSettingsSchema } from '../utils/admin-settings.schemas';
import styles from './settings-shared.module.css';

export interface NotificationSettingsFormProps {
    initialValues: NotificationSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: number) => void;
}

export const NotificationSettingsForm: React.FC<NotificationSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateNotifications, { isLoading }] = useUpdateNotificationSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<NotificationSettingsDto>({
        resolver: zodResolver(notificationSettingsSchema),
        defaultValues: initialValues,
    });

    const isReadOnly = !canEdit || isLoading;

    const onSubmit = async (values: NotificationSettingsDto) => {
        if (!canEdit) return;
        setServerError(null);
        try {
            const response = await updateNotifications({
                ...values,
                expectedRevision,
            }).unwrap();
            if (response.data) {
                reset(response.data.notifications);
                onSaveSuccess('Notifications & Templates', response.data.version);
            }
        } catch (err: unknown) {
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update Notifications & Templates settings.'));
        }
    };

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>Notifications & Templates</h2>
                    <p className={styles.sectionSubtitle}>
                        Manage global notification channels, automated engagement reminders, and system message
                        templates.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Delivery Channels & Reminders</h3>
                <div className={styles.gridTwoCol}>
                    <label className={styles.toggleRow}>
                        <div className={styles.toggleMeta}>
                            <span className={styles.toggleTitle}>Push Notifications</span>
                            <span className={styles.toggleDesc}>Dispatch real-time mobile and web push alerts.</span>
                        </div>
                        <input
                            type="checkbox"
                            className={styles.checkboxControl}
                            disabled={isReadOnly}
                            {...register('pushNotificationsEnabled')}
                        />
                    </label>

                    <label className={styles.toggleRow}>
                        <div className={styles.toggleMeta}>
                            <span className={styles.toggleTitle}>Email Notifications</span>
                            <span className={styles.toggleDesc}>Send transactional and digest emails to members.</span>
                        </div>
                        <input
                            type="checkbox"
                            className={styles.checkboxControl}
                            disabled={isReadOnly}
                            {...register('emailNotificationsEnabled')}
                        />
                    </label>

                    <label className={styles.toggleRow}>
                        <div className={styles.toggleMeta}>
                            <span className={styles.toggleTitle}>Recommendation Reminders</span>
                            <span className={styles.toggleDesc}>Notify members about unread Lumen suggestions.</span>
                        </div>
                        <input
                            type="checkbox"
                            className={styles.checkboxControl}
                            disabled={isReadOnly}
                            {...register('recommendationRemindersEnabled')}
                        />
                    </label>

                    <label className={styles.toggleRow}>
                        <div className={styles.toggleMeta}>
                            <span className={styles.toggleTitle}>Subscription Expiry Warnings</span>
                            <span className={styles.toggleDesc}>Remind subscribers prior to plan expiration.</span>
                        </div>
                        <input
                            type="checkbox"
                            className={styles.checkboxControl}
                            disabled={isReadOnly}
                            {...register('subscriptionExpiryWarningsEnabled')}
                        />
                    </label>
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="inactiveUserPromptDays" className={styles.label}>
                        Inactivity Prompt Threshold (Days) <span className={styles.required}>*</span>
                    </label>
                    <input
                        id="inactiveUserPromptDays"
                        type="number"
                        min={ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MIN}
                        max={ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MAX}
                        className={styles.input}
                        disabled={isReadOnly}
                        {...register('inactiveUserPromptDays', { valueAsNumber: true })}
                    />
                    <span className={styles.helperText}>
                        Allowed range: {ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MIN}–
                        {ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MAX} days before sending inactivity reminder copy
                    </span>
                    {errors.inactiveUserPromptDays && (
                        <span className={styles.fieldError}>{errors.inactiveUserPromptDays.message}</span>
                    )}
                </div>
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Message Templates</h3>
                {NOTIFICATION_TEMPLATE_ORDER.map((templateKey) => {
                    const meta = NOTIFICATION_TEMPLATE_META[templateKey];
                    const templateErrors = errors.templates?.[templateKey];

                    return (
                        <div key={templateKey} className={styles.templateCard}>
                            <div className={styles.toggleMeta}>
                                <span className={styles.toggleTitle}>{meta.label}</span>
                                <span className={styles.helperText}>{meta.description}</span>
                            </div>

                            <div className={styles.fieldGroup}>
                                <label htmlFor={`template-${templateKey}-subject`} className={styles.label}>
                                    Subject <span className={styles.required}>*</span>
                                </label>
                                <input
                                    id={`template-${templateKey}-subject`}
                                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH}
                                    className={styles.input}
                                    disabled={isReadOnly}
                                    {...register(`templates.${templateKey}.subject`)}
                                />
                                {templateErrors?.subject && (
                                    <span className={styles.fieldError}>{templateErrors.subject.message}</span>
                                )}
                            </div>

                            <div className={styles.fieldGroup}>
                                <label htmlFor={`template-${templateKey}-body`} className={styles.label}>
                                    Body <span className={styles.required}>*</span>
                                </label>
                                <textarea
                                    id={`template-${templateKey}-body`}
                                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH}
                                    className={styles.textarea}
                                    disabled={isReadOnly}
                                    {...register(`templates.${templateKey}.body`)}
                                />
                                {templateErrors?.body && (
                                    <span className={styles.fieldError}>{templateErrors.body.message}</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in Notifications & Templates'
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
                        {isLoading ? 'Saving...' : 'Save Notification Settings'}
                    </button>
                </div>
            </div>
        </form>
    );
};
