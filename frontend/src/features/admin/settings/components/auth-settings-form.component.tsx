import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateAuthSettingsMutation } from '../api/admin-settings.api';
import { ADMIN_SETTINGS_BOUNDS } from '../constants/admin-settings.constants';
import type { AuthSettingsDto } from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { authSettingsSchema } from '../utils/admin-settings.schemas';
import { SettingsConfirmationModal } from './settings-confirmation-modal.component';
import styles from './settings-shared.module.css';

export interface AuthSettingsFormProps {
    initialValues: AuthSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: string) => void;
}

const buildAuthImpactBullets = (initialValues: AuthSettingsDto, nextValues: AuthSettingsDto): string[] => {
    const bullets: string[] = [];
    if (initialValues.allowRegistrations && !nextValues.allowRegistrations) {
        bullets.push('New user signups will be blocked across web and mobile registration flows.');
    }
    if (initialValues.enableEmailLogin && !nextValues.enableEmailLogin) {
        bullets.push('Members using email and password credentials will not be able to sign in.');
    }
    if (initialValues.enableGoogleLogin && !nextValues.enableGoogleLogin) {
        bullets.push('Google OAuth sign-in will be disabled until re-enabled.');
    }
    return bullets;
};

export const AuthSettingsForm: React.FC<AuthSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateAuth, { isLoading }] = useUpdateAuthSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);
    const [pendingConfirmValues, setPendingConfirmValues] = useState<AuthSettingsDto | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isDirty },
    } = useForm<AuthSettingsDto>({
        resolver: zodResolver(authSettingsSchema),
        defaultValues: initialValues,
    });

    const [enableEmailLogin, enableGoogleLogin] = useWatch({
        control,
        name: ['enableEmailLogin', 'enableGoogleLogin'],
    });
    const isReadOnly = !canEdit || isLoading;

    const persistAuthSettings = async (values: AuthSettingsDto) => {
        setServerError(null);
        try {
            const response = await updateAuth({
                ...values,
                expectedRevision,
            }).unwrap();
            setPendingConfirmValues(null);
            if (response.data) {
                reset(response.data.authentication);
                onSaveSuccess('Authentication & Security', response.data.version);
            }
        } catch (err: unknown) {
            setPendingConfirmValues(null);
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update Authentication & Security settings.'));
        }
    };

    const onSubmit = (values: AuthSettingsDto) => {
        if (!canEdit) return;
        const impactBullets = buildAuthImpactBullets(initialValues, values);
        if (impactBullets.length > 0) {
            setPendingConfirmValues(values);
            return;
        }
        void persistAuthSettings(values);
    };

    const confirmBullets = pendingConfirmValues ? buildAuthImpactBullets(initialValues, pendingConfirmValues) : [];

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>Authentication & Security</h2>
                    <p className={styles.sectionSubtitle}>
                        Configure signup onboarding gates, enabled login methods, session lifetimes, and brute-force
                        lockout thresholds.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Access & Onboarding Gates</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Allow New Registrations</span>
                        <span className={styles.toggleDesc}>
                            Controls whether new accounts can be created via email signup or Google OAuth.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('allowRegistrations')}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Require Email Verification</span>
                        <span className={styles.toggleDesc}>
                            Requires members to verify email OTP ownership before advancing into onboarding.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('requireEmailVerification')}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Require Profile Completion</span>
                        <span className={styles.toggleDesc}>
                            Blocks discovery and matching until mandatory onboarding steps are completed.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('requireProfileCompletion')}
                    />
                </label>
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Login Providers</h3>
                {!enableEmailLogin && !enableGoogleLogin && (
                    <div className={styles.errorBanner}>
                        At least one login method (Email & Password or Google OAuth) must remain enabled.
                    </div>
                )}

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Email & Password Login</span>
                        <span className={styles.toggleDesc}>
                            Allows existing and new accounts to authenticate with email credentials.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('enableEmailLogin')}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Google OAuth Login</span>
                        <span className={styles.toggleDesc}>
                            Enables Google identity sign-in and one-click registration.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('enableGoogleLogin')}
                    />
                </label>
                {errors.enableEmailLogin && (
                    <span className={styles.fieldError}>{errors.enableEmailLogin.message}</span>
                )}
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Session & Lockout Bounds</h3>
                <div className={styles.gridTwoCol}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="sessionTimeoutDays" className={styles.label}>
                            Session Timeout (Days) <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="sessionTimeoutDays"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('sessionTimeoutDays', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MAX} days
                        </span>
                        {errors.sessionTimeoutDays && (
                            <span className={styles.fieldError}>{errors.sessionTimeoutDays.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="maxFailedLoginAttempts" className={styles.label}>
                            Max Failed Login Attempts <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="maxFailedLoginAttempts"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('maxFailedLoginAttempts', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MAX} attempts
                        </span>
                        {errors.maxFailedLoginAttempts && (
                            <span className={styles.fieldError}>{errors.maxFailedLoginAttempts.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="lockoutDurationMinutes" className={styles.label}>
                            Lockout Duration (Minutes) <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="lockoutDurationMinutes"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('lockoutDurationMinutes', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MAX} minutes
                        </span>
                        {errors.lockoutDurationMinutes && (
                            <span className={styles.fieldError}>{errors.lockoutDurationMinutes.message}</span>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="verificationLinkExpiryHours" className={styles.label}>
                            Verification Link Expiry (Hours) <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="verificationLinkExpiryHours"
                            type="number"
                            min={ADMIN_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MIN}
                            max={ADMIN_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MAX}
                            className={styles.input}
                            disabled={isReadOnly}
                            {...register('verificationLinkExpiryHours', { valueAsNumber: true })}
                        />
                        <span className={styles.helperText}>
                            Allowed range: {ADMIN_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MIN}–
                            {ADMIN_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MAX} hours
                        </span>
                        {errors.verificationLinkExpiryHours && (
                            <span className={styles.fieldError}>{errors.verificationLinkExpiryHours.message}</span>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in Authentication & Security'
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
                        {isLoading ? 'Saving...' : 'Save Auth Settings'}
                    </button>
                </div>
            </div>

            <SettingsConfirmationModal
                isOpen={pendingConfirmValues !== null}
                title="Confirm Authentication Restriction"
                warningMessage="You are disabling one or more platform registration or login capabilities."
                impactBullets={confirmBullets}
                confirmLabel="Confirm & Apply"
                isConfirming={isLoading}
                variant="danger"
                onCancel={() => setPendingConfirmValues(null)}
                onConfirm={() => {
                    if (pendingConfirmValues) {
                        void persistAuthSettings(pendingConfirmValues);
                    }
                }}
            />
        </form>
    );
};
