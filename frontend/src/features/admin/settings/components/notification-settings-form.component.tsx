import React, { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateNotificationSettingsMutation } from '../api/admin-settings.api';
import { ADMIN_SETTINGS_BOUNDS, NOTIFICATION_TEMPLATE_BADGE_LABELS } from '../constants/admin-settings.constants';
import type {
    NotificationSettingsDto,
    NotificationTemplateEditableDto,
    NotificationTemplateRecordDto,
} from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { notificationSettingsSchema } from '../utils/admin-settings.schemas';
import { NotificationTemplateModal } from './notification-template-modal.component';
import { SettingsConfirmationModal } from './settings-confirmation-modal.component';
import styles from './settings-shared.module.css';

export interface NotificationSettingsFormProps {
    initialValues: NotificationSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: string) => void;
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
    const [modalState, setModalState] = useState<{ mode: 'create' | 'edit'; index: number | null } | null>(null);
    const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);

    const {
        control,
        register,
        handleSubmit,
        reset,
        getValues,
        formState: { errors, isDirty },
    } = useForm<NotificationSettingsDto>({
        resolver: zodResolver(notificationSettingsSchema),
        defaultValues: initialValues,
    });

    const {
        fields: templateFields,
        append,
        update,
        remove,
    } = useFieldArray({
        control,
        name: 'templates',
        keyName: 'fieldKey',
    });

    const isReadOnly = !canEdit || isLoading;
    const watchedTemplates = useWatch({ control, name: 'templates' }) ?? initialValues.templates;
    const customTemplateCount = watchedTemplates.filter((template) => !template.isCore).length;
    const canAddCustomTemplate = !isReadOnly && customTemplateCount < ADMIN_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES;

    const handleToggleTemplate = (index: number) => {
        if (isReadOnly) return;
        const current = getValues(`templates.${index}`);
        update(index, {
            ...current,
            isEnabled: !current.isEnabled,
        });
    };

    const handleModalSave = (values: NotificationTemplateEditableDto) => {
        if (!modalState || isReadOnly) return;

        if (modalState.mode === 'create') {
            append({
                id: '',
                key: values.key,
                name: values.name,
                description: values.description,
                subject: values.subject,
                body: values.body,
                isCore: false,
                isEnabled: values.isEnabled,
                createdAt: '',
                updatedAt: '',
            });
        } else if (modalState.index !== null) {
            const current = getValues(`templates.${modalState.index}`);
            update(modalState.index, {
                ...current,
                key: current.isCore ? current.key : values.key,
                name: values.name,
                description: values.description,
                subject: values.subject,
                body: values.body,
                isEnabled: values.isEnabled,
            });
        }

        setModalState(null);
    };

    const handleConfirmDelete = () => {
        if (pendingDeleteIndex === null || isReadOnly) return;
        const target = getValues(`templates.${pendingDeleteIndex}`);
        if (target && !target.isCore) {
            remove(pendingDeleteIndex);
        }
        setPendingDeleteIndex(null);
    };

    const activeModalTemplate: NotificationTemplateRecordDto | undefined =
        modalState?.mode === 'edit' && modalState.index !== null ? watchedTemplates[modalState.index] : undefined;

    const existingModalKeys = watchedTemplates
        .filter((_, idx) => modalState?.mode !== 'edit' || idx !== modalState.index)
        .map((template) => template.key);

    const pendingDeleteTemplate = pendingDeleteIndex !== null ? watchedTemplates[pendingDeleteIndex] : undefined;

    const onSubmit = async (values: NotificationSettingsDto) => {
        if (!canEdit) return;
        setServerError(null);
        try {
            const templatesPayload: NotificationTemplateEditableDto[] = values.templates.map((template) => ({
                ...(template.id ? { id: template.id } : {}),
                key: template.key,
                name: template.name,
                description: template.description,
                subject: template.subject,
                body: template.body,
                isEnabled: template.isEnabled,
                isCore: template.isCore,
            }));

            const response = await updateNotifications({
                pushNotificationsEnabled: values.pushNotificationsEnabled,
                emailNotificationsEnabled: values.emailNotificationsEnabled,
                recommendationRemindersEnabled: values.recommendationRemindersEnabled,
                subscriptionExpiryWarningsEnabled: values.subscriptionExpiryWarningsEnabled,
                inactiveUserPromptDays: values.inactiveUserPromptDays,
                templates: templatesPayload,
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
        <>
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
                                <span className={styles.toggleDesc}>
                                    Dispatch real-time mobile and web push alerts.
                                </span>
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
                                <span className={styles.toggleDesc}>
                                    Send transactional and digest emails to members.
                                </span>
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
                                <span className={styles.toggleDesc}>
                                    Notify members about unread Lumen suggestions.
                                </span>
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
                            {ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MAX} days before sending inactivity reminder
                            copy
                        </span>
                        {errors.inactiveUserPromptDays && (
                            <span className={styles.fieldError}>{errors.inactiveUserPromptDays.message}</span>
                        )}
                    </div>
                </div>

                <div className={styles.dividerGroup}>
                    <div className={styles.templateGroupHeader}>
                        <div>
                            <h3 className={styles.groupTitle}>Message Templates</h3>
                            <span className={styles.helperText}>
                                Custom templates: {customTemplateCount}/{ADMIN_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES}.
                                Catalog edits are staged until you save.
                            </span>
                        </div>
                        <button
                            type="button"
                            className={styles.btnSmall}
                            disabled={!canAddCustomTemplate}
                            onClick={() => setModalState({ mode: 'create', index: null })}
                        >
                            + Add Template
                        </button>
                    </div>

                    {errors.templates?.message && <span className={styles.fieldError}>{errors.templates.message}</span>}

                    {templateFields.map((template, index) => {
                        const liveTemplate = watchedTemplates[index] ?? template;
                        const templateErrors = errors.templates?.[index];
                        const rowKey = template.id || template.fieldKey;

                        return (
                            <div key={rowKey} className={styles.templateCard}>
                                <div className={styles.templateHeader}>
                                    <div className={styles.toggleMeta}>
                                        <div className={styles.templateTitleRow}>
                                            <span className={styles.toggleTitle}>{liveTemplate.name}</span>
                                            <code className={styles.templateKeyCode}>{liveTemplate.key}</code>
                                        </div>
                                        {liveTemplate.description && (
                                            <span className={styles.helperText}>{liveTemplate.description}</span>
                                        )}
                                    </div>

                                    <div className={styles.templateBadgeGroup}>
                                        <span className={liveTemplate.isCore ? styles.badgeCore : styles.badgeCustom}>
                                            {liveTemplate.isCore
                                                ? NOTIFICATION_TEMPLATE_BADGE_LABELS.CORE
                                                : NOTIFICATION_TEMPLATE_BADGE_LABELS.CUSTOM}
                                        </span>
                                        <span
                                            className={
                                                liveTemplate.isEnabled ? styles.badgeEnabled : styles.badgeDisabled
                                            }
                                        >
                                            {liveTemplate.isEnabled
                                                ? NOTIFICATION_TEMPLATE_BADGE_LABELS.ENABLED
                                                : NOTIFICATION_TEMPLATE_BADGE_LABELS.DISABLED}
                                        </span>
                                    </div>
                                </div>

                                <div className={styles.templateActions}>
                                    <button
                                        type="button"
                                        className={styles.btnSmall}
                                        disabled={isReadOnly}
                                        onClick={() => handleToggleTemplate(index)}
                                    >
                                        {liveTemplate.isEnabled ? 'Disable' : 'Enable'}
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.btnSmall}
                                        disabled={isReadOnly}
                                        onClick={() => setModalState({ mode: 'edit', index })}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.btnDangerSmall}
                                        disabled={isReadOnly || liveTemplate.isCore}
                                        title={
                                            liveTemplate.isCore
                                                ? 'Core system templates cannot be deleted'
                                                : 'Delete custom template'
                                        }
                                        onClick={() => setPendingDeleteIndex(index)}
                                    >
                                        Delete
                                    </button>
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor={`template-${rowKey}-subject`} className={styles.label}>
                                        Subject <span className={styles.required}>*</span>
                                    </label>
                                    <input
                                        id={`template-${rowKey}-subject`}
                                        maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH}
                                        className={styles.input}
                                        disabled={isReadOnly}
                                        {...register(`templates.${index}.subject`)}
                                    />
                                    {templateErrors?.subject && (
                                        <span className={styles.fieldError}>{templateErrors.subject.message}</span>
                                    )}
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor={`template-${rowKey}-body`} className={styles.label}>
                                        Body <span className={styles.required}>*</span>
                                    </label>
                                    <textarea
                                        id={`template-${rowKey}-body`}
                                        maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH}
                                        className={styles.textarea}
                                        disabled={isReadOnly}
                                        {...register(`templates.${index}.body`)}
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

            <NotificationTemplateModal
                isOpen={modalState !== null}
                mode={modalState?.mode ?? 'create'}
                initialTemplate={activeModalTemplate}
                existingKeys={existingModalKeys}
                isReadOnly={isReadOnly}
                onSave={handleModalSave}
                onCancel={() => setModalState(null)}
            />

            <SettingsConfirmationModal
                isOpen={pendingDeleteIndex !== null && Boolean(pendingDeleteTemplate)}
                title="Delete Custom Notification Template"
                warningMessage={`Are you sure you want to remove "${pendingDeleteTemplate?.name ?? ''}" (${pendingDeleteTemplate?.key ?? ''}) from the template catalog?`}
                impactBullets={[
                    'The template is staged for removal and will be permanently deleted when you save Notification Settings.',
                    'Deleting a custom template bumps the minor configuration version.',
                ]}
                confirmLabel="Stage Deletion"
                isConfirming={isLoading}
                variant="danger"
                onConfirm={handleConfirmDelete}
                onCancel={() => setPendingDeleteIndex(null)}
            />
        </>
    );
};
