import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateGeneralSettingsMutation } from '../api/admin-settings.api';
import { ADMIN_SETTINGS_BOUNDS } from '../constants/admin-settings.constants';
import type { GeneralSettingsDto } from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { generalSettingsSchema } from '../utils/admin-settings.schemas';
import { SettingsConfirmationModal } from './settings-confirmation-modal.component';
import styles from './settings-shared.module.css';

export interface GeneralSettingsFormProps {
    initialValues: GeneralSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: number) => void;
}

export const GeneralSettingsForm: React.FC<GeneralSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateGeneral, { isLoading }] = useUpdateGeneralSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);
    const [pendingConfirmValues, setPendingConfirmValues] = useState<GeneralSettingsDto | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isDirty },
    } = useForm<GeneralSettingsDto>({
        resolver: zodResolver(generalSettingsSchema),
        defaultValues: initialValues,
    });

    const maintenanceMode = useWatch({ control, name: 'maintenanceMode' });
    const isReadOnly = !canEdit || isLoading;

    const persistGeneralSettings = async (values: GeneralSettingsDto) => {
        setServerError(null);
        try {
            const response = await updateGeneral({
                ...values,
                expectedRevision,
            }).unwrap();
            setPendingConfirmValues(null);
            if (response.data) {
                reset(response.data.general);
                onSaveSuccess('General & Maintenance', response.data.version);
            }
        } catch (err: unknown) {
            setPendingConfirmValues(null);
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update General & Maintenance settings.'));
        }
    };

    const onSubmit = (values: GeneralSettingsDto) => {
        if (!canEdit) return;
        if (!initialValues.maintenanceMode && values.maintenanceMode) {
            setPendingConfirmValues(values);
            return;
        }
        void persistGeneralSettings(values);
    };

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>General & Maintenance</h2>
                    <p className={styles.sectionSubtitle}>
                        Manage platform identity, legal URLs, public support contacts, and maintenance controls.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Platform Identity</h3>
                <div className={styles.gridTwoCol}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="platformName" className={styles.label}>
                            Platform Name <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="platformName"
                            className={styles.input}
                            maxLength={ADMIN_SETTINGS_BOUNDS.PLATFORM_NAME_MAX_LENGTH}
                            disabled={isReadOnly}
                            {...register('platformName')}
                        />
                        {errors.platformName && (
                            <span className={styles.fieldError}>{errors.platformName.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="supportEmail" className={styles.label}>
                            Support Email <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="supportEmail"
                            type="email"
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('supportEmail')}
                        />
                        {errors.supportEmail && (
                            <span className={styles.fieldError}>{errors.supportEmail.message}</span>
                        )}
                    </div>
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="platformDescription" className={styles.label}>
                        Platform Description
                    </label>
                    <textarea
                        id="platformDescription"
                        className={styles.textarea}
                        maxLength={ADMIN_SETTINGS_BOUNDS.DESCRIPTION_MAX_LENGTH}
                        disabled={isReadOnly}
                        {...register('platformDescription')}
                    />
                    {errors.platformDescription && (
                        <span className={styles.fieldError}>{errors.platformDescription.message}</span>
                    )}
                </div>

                <div className={styles.gridTwoCol}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="logoUrl" className={styles.label}>
                            Logo URL
                        </label>
                        <input
                            id="logoUrl"
                            type="url"
                            placeholder="https://..."
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('logoUrl')}
                        />
                        {errors.logoUrl && <span className={styles.fieldError}>{errors.logoUrl.message}</span>}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="faviconUrl" className={styles.label}>
                            Favicon URL
                        </label>
                        <input
                            id="faviconUrl"
                            type="url"
                            placeholder="https://..."
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('faviconUrl')}
                        />
                        {errors.faviconUrl && <span className={styles.fieldError}>{errors.faviconUrl.message}</span>}
                    </div>
                </div>
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Legal Links & Contact</h3>
                <div className={styles.gridTwoCol}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="helpCenterUrl" className={styles.label}>
                            Help Center URL
                        </label>
                        <input
                            id="helpCenterUrl"
                            type="url"
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('helpCenterUrl')}
                        />
                        {errors.helpCenterUrl && (
                            <span className={styles.fieldError}>{errors.helpCenterUrl.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="privacyPolicyUrl" className={styles.label}>
                            Privacy Policy URL
                        </label>
                        <input
                            id="privacyPolicyUrl"
                            type="url"
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('privacyPolicyUrl')}
                        />
                        {errors.privacyPolicyUrl && (
                            <span className={styles.fieldError}>{errors.privacyPolicyUrl.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="termsOfServiceUrl" className={styles.label}>
                            Terms of Service URL
                        </label>
                        <input
                            id="termsOfServiceUrl"
                            type="url"
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('termsOfServiceUrl')}
                        />
                        {errors.termsOfServiceUrl && (
                            <span className={styles.fieldError}>{errors.termsOfServiceUrl.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="contactPhone" className={styles.label}>
                            Contact Phone
                        </label>
                        <input
                            id="contactPhone"
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('contactPhone')}
                        />
                    </div>
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="contactAddress" className={styles.label}>
                        Contact Address
                    </label>
                    <input
                        id="contactAddress"
                        className={styles.input}
                        disabled={isReadOnly}
                        {...register('contactAddress')}
                    />
                </div>
            </div>

            <div className={`${styles.dividerGroup} ${maintenanceMode ? styles.maintenanceGroupActive : ''}`}>
                <h3 className={styles.groupTitle}>Maintenance Controls</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Maintenance Mode</span>
                        <span className={styles.toggleDesc}>
                            Restricts user-facing endpoints while keeping Admin Portal access operational.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('maintenanceMode')}
                    />
                </label>

                {maintenanceMode && (
                    <div className={styles.warningBanner}>
                        Maintenance mode is active in this draft. Saving will display the maintenance notice to members.
                    </div>
                )}

                <div className={styles.fieldGroup}>
                    <label htmlFor="maintenanceMessage" className={styles.label}>
                        Maintenance Notice Message
                    </label>
                    <textarea
                        id="maintenanceMessage"
                        className={styles.textarea}
                        maxLength={ADMIN_SETTINGS_BOUNDS.MAINTENANCE_MESSAGE_MAX_LENGTH}
                        disabled={isReadOnly}
                        {...register('maintenanceMessage')}
                    />
                    {errors.maintenanceMessage && (
                        <span className={styles.fieldError}>{errors.maintenanceMessage.message}</span>
                    )}
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in General & Maintenance'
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
                        {isLoading ? 'Saving...' : 'Save General Settings'}
                    </button>
                </div>
            </div>

            <SettingsConfirmationModal
                isOpen={pendingConfirmValues !== null}
                title="Enable Maintenance Mode?"
                warningMessage="Turning on Maintenance Mode immediately blocks member access across user-facing routes."
                impactBullets={[
                    'Public authentication, discovery, matching, and billing endpoints will return maintenance status.',
                    'Admin Portal routes and appeal submission endpoints remain accessible.',
                ]}
                confirmLabel="Enable Maintenance Mode"
                isConfirming={isLoading}
                variant="danger"
                onCancel={() => setPendingConfirmValues(null)}
                onConfirm={() => {
                    if (pendingConfirmValues) {
                        void persistGeneralSettings(pendingConfirmValues);
                    }
                }}
            />
        </form>
    );
};
