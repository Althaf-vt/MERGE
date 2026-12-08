import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { useChangeOwnAdminPasswordMutation } from '../api/admin-account.api';
import { ADMIN_ACCOUNT_BOUNDS } from '../constants/admin-account.constants';
import type { ChangeAdminPasswordPayload } from '../types/admin-account.types';
import { changeAdminPasswordSchema } from '../utils/admin-account.schemas';
import styles from './admin-account-cards.module.css';

const DEFAULT_PASSWORD_VALUES: ChangeAdminPasswordPayload = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    revokeOtherSessions: true,
};

export const PasswordSecurityCard: React.FC = () => {
    const [changePassword, { isLoading }] = useChangeOwnAdminPasswordMutation();
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<ChangeAdminPasswordPayload>({
        resolver: zodResolver(changeAdminPasswordSchema),
        defaultValues: DEFAULT_PASSWORD_VALUES,
    });

    const onSubmit = async (values: ChangeAdminPasswordPayload) => {
        setFeedback(null);
        try {
            await changePassword(values).unwrap();
            reset(DEFAULT_PASSWORD_VALUES);
            setFeedback({
                type: 'success',
                message: values.revokeOtherSessions
                    ? 'Password updated and other active sessions signed out.'
                    : 'Password updated successfully.',
            });
        } catch (err: unknown) {
            setFeedback({
                type: 'error',
                message: getErrorMessage(err, 'Failed to change password.'),
            });
        }
    };

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Password & Credentials</h2>
                    <p className={styles.cardSubtitle}>
                        Rotate your administrator password and optionally sign out other active devices.
                    </p>
                </div>
            </div>

            {feedback && (
                <div className={feedback.type === 'error' ? styles.errorBanner : styles.successBanner}>
                    {feedback.message}
                </div>
            )}

            <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className={styles.fieldGroup}>
                    <label htmlFor="adminCurrentPassword" className={styles.label}>
                        Current Password
                    </label>
                    <input
                        id="adminCurrentPassword"
                        type="password"
                        autoComplete="current-password"
                        className={styles.input}
                        disabled={isLoading}
                        {...register('currentPassword')}
                    />
                    {errors.currentPassword && (
                        <span className={styles.fieldError}>{errors.currentPassword.message}</span>
                    )}
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="adminNewPassword" className={styles.label}>
                        New Password
                    </label>
                    <input
                        id="adminNewPassword"
                        type="password"
                        autoComplete="new-password"
                        maxLength={ADMIN_ACCOUNT_BOUNDS.PASSWORD_MAX_LENGTH}
                        className={styles.input}
                        disabled={isLoading}
                        {...register('newPassword')}
                    />
                    <span className={styles.helperText}>
                        Minimum {ADMIN_ACCOUNT_BOUNDS.PASSWORD_MIN_LENGTH} characters with uppercase, lowercase, number,
                        and special symbol.
                    </span>
                    {errors.newPassword && <span className={styles.fieldError}>{errors.newPassword.message}</span>}
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="adminConfirmPassword" className={styles.label}>
                        Confirm New Password
                    </label>
                    <input
                        id="adminConfirmPassword"
                        type="password"
                        autoComplete="new-password"
                        maxLength={ADMIN_ACCOUNT_BOUNDS.PASSWORD_MAX_LENGTH}
                        className={styles.input}
                        disabled={isLoading}
                        {...register('confirmPassword')}
                    />
                    {errors.confirmPassword && (
                        <span className={styles.fieldError}>{errors.confirmPassword.message}</span>
                    )}
                </div>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Sign Out Other Sessions</span>
                        <span className={styles.helperText}>
                            Immediately revokes all other active administrator sessions after password change.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isLoading}
                        {...register('revokeOtherSessions')}
                    />
                </label>

                <div className={styles.footerRow}>
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        disabled={!isDirty || isLoading}
                        onClick={() => {
                            setFeedback(null);
                            reset(DEFAULT_PASSWORD_VALUES);
                        }}
                    >
                        Reset
                    </button>
                    <button type="submit" className={styles.btnPrimary} disabled={!isDirty || isLoading}>
                        {isLoading ? 'Updating...' : 'Update Password'}
                    </button>
                </div>
            </form>
        </section>
    );
};
