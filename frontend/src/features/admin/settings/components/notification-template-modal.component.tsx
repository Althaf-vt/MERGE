import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import { ADMIN_SETTINGS_BOUNDS } from '../constants/admin-settings.constants';
import type { NotificationTemplateEditableDto, NotificationTemplateRecordDto } from '../types/admin-settings.types';
import { notificationTemplateFormSchema } from '../utils/admin-settings.schemas';
import styles from './settings-shared.module.css';

export interface NotificationTemplateModalProps {
    isOpen: boolean;
    mode: 'create' | 'edit';
    initialTemplate?: NotificationTemplateRecordDto;
    existingKeys: readonly string[];
    isReadOnly?: boolean;
    onSave: (values: NotificationTemplateEditableDto) => void;
    onCancel: () => void;
}

interface NotificationTemplateModalBodyProps {
    mode: 'create' | 'edit';
    initialTemplate?: NotificationTemplateRecordDto;
    existingKeys: readonly string[];
    isReadOnly: boolean;
    onSave: (values: NotificationTemplateEditableDto) => void;
    onCancel: () => void;
}

const NotificationTemplateModalBody: React.FC<NotificationTemplateModalBodyProps> = ({
    mode,
    initialTemplate,
    existingKeys,
    isReadOnly,
    onSave,
    onCancel,
}) => {
    const isCore = Boolean(initialTemplate?.isCore);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm<NotificationTemplateEditableDto>({
        resolver: zodResolver(notificationTemplateFormSchema),
        defaultValues: initialTemplate
            ? {
                  key: initialTemplate.key,
                  name: initialTemplate.name,
                  description: initialTemplate.description,
                  subject: initialTemplate.subject,
                  body: initialTemplate.body,
                  isEnabled: initialTemplate.isEnabled,
              }
            : {
                  key: '',
                  name: '',
                  description: '',
                  subject: '',
                  body: '',
                  isEnabled: true,
              },
    });

    const handleFormSubmit = (values: NotificationTemplateEditableDto) => {
        if (isReadOnly) return;

        const normalizedKey = isCore && initialTemplate ? initialTemplate.key : values.key.trim().toLowerCase();
        const hasCollision = existingKeys.some((existing) => existing.toLowerCase() === normalizedKey.toLowerCase());
        if (hasCollision) {
            setError('key', { message: 'A notification template with this key already exists.' });
            return;
        }

        onSave({
            ...values,
            key: normalizedKey,
            name: values.name.trim(),
            description: values.description.trim(),
            subject: values.subject.trim(),
            body: values.body.trim(),
        });
    };

    return (
        <form className={styles.modalForm} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
            <div className={styles.fieldGroup}>
                <label htmlFor="modal-template-key" className={styles.label}>
                    Template Key <span className={styles.required}>*</span>
                </label>
                <input
                    id="modal-template-key"
                    autoFocus={!isCore}
                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_KEY_MAX_LENGTH}
                    className={styles.input}
                    disabled={isCore || isReadOnly}
                    placeholder="e.g. welcome_bonus_alert"
                    {...register('key')}
                />
                <span className={styles.helperText}>
                    {isCore
                        ? 'Core system template keys are immutable.'
                        : 'ASCII alphanumeric segments separated by single underscores (saved lowercase).'}
                </span>
                {errors.key && <span className={styles.fieldError}>{errors.key.message}</span>}
            </div>

            <div className={styles.fieldGroup}>
                <label htmlFor="modal-template-name" className={styles.label}>
                    Display Name <span className={styles.required}>*</span>
                </label>
                <input
                    id="modal-template-name"
                    autoFocus={isCore}
                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_NAME_MAX_LENGTH}
                    className={styles.input}
                    disabled={isReadOnly}
                    {...register('name')}
                />
                {errors.name && <span className={styles.fieldError}>{errors.name.message}</span>}
            </div>

            <div className={styles.fieldGroup}>
                <label htmlFor="modal-template-description" className={styles.label}>
                    Description
                </label>
                <input
                    id="modal-template-description"
                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_DESC_MAX_LENGTH}
                    className={styles.input}
                    disabled={isReadOnly}
                    {...register('description')}
                />
                {errors.description && <span className={styles.fieldError}>{errors.description.message}</span>}
            </div>

            <div className={styles.fieldGroup}>
                <label htmlFor="modal-template-subject" className={styles.label}>
                    Subject <span className={styles.required}>*</span>
                </label>
                <input
                    id="modal-template-subject"
                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH}
                    className={styles.input}
                    disabled={isReadOnly}
                    {...register('subject')}
                />
                {errors.subject && <span className={styles.fieldError}>{errors.subject.message}</span>}
            </div>

            <div className={styles.fieldGroup}>
                <label htmlFor="modal-template-body" className={styles.label}>
                    Body <span className={styles.required}>*</span>
                </label>
                <textarea
                    id="modal-template-body"
                    maxLength={ADMIN_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH}
                    className={styles.textarea}
                    disabled={isReadOnly}
                    {...register('body')}
                />
                {errors.body && <span className={styles.fieldError}>{errors.body.message}</span>}
            </div>

            <label className={styles.toggleRow}>
                <div className={styles.toggleMeta}>
                    <span className={styles.toggleTitle}>Template Enabled</span>
                    <span className={styles.toggleDesc}>Allow operational services to dispatch this template.</span>
                </div>
                <input
                    type="checkbox"
                    className={styles.checkboxControl}
                    disabled={isReadOnly}
                    {...register('isEnabled')}
                />
            </label>

            <div className={styles.footerBar}>
                <span className={styles.helperText}>Changes are staged until you save Notification Settings.</span>
                <div className={styles.actionRow}>
                    <button type="button" className={styles.btnSecondary} onClick={onCancel}>
                        Cancel
                    </button>
                    <button type="submit" className={styles.btnPrimary} disabled={isReadOnly}>
                        {mode === 'create' ? 'Stage Template' : 'Apply Changes'}
                    </button>
                </div>
            </div>
        </form>
    );
};

export const NotificationTemplateModal: React.FC<NotificationTemplateModalProps> = ({
    isOpen,
    mode,
    initialTemplate,
    existingKeys,
    isReadOnly = false,
    onSave,
    onCancel,
}) => {
    return (
        <AdminModal
            isOpen={isOpen}
            onClose={onCancel}
            title={mode === 'create' ? 'Add Notification Template' : 'Edit Notification Template'}
            subtitle={initialTemplate?.isCore ? 'CORE SYSTEM TEMPLATE (KEY PROTECTED)' : 'CUSTOM NOTIFICATION TEMPLATE'}
            maxWidth="620px"
        >
            {isOpen && (
                <NotificationTemplateModalBody
                    key={`${mode}-${initialTemplate?.id ?? initialTemplate?.key ?? 'new'}`}
                    mode={mode}
                    initialTemplate={initialTemplate}
                    existingKeys={existingKeys}
                    isReadOnly={isReadOnly}
                    onSave={onSave}
                    onCancel={onCancel}
                />
            )}
        </AdminModal>
    );
};
