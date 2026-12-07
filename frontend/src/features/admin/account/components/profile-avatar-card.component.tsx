import React, { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import {
    useRemoveOwnAdminPhotoMutation,
    useUpdateOwnAdminProfileMutation,
    useUploadOwnAdminPhotoMutation,
} from '../api/admin-account.api';
import { ADMIN_ACCOUNT_BOUNDS } from '../constants/admin-account.constants';
import type { AdminAccountProfileDto, UpdateAdminProfilePayload } from '../types/admin-account.types';
import { formatAccountTimestamp, updateAdminProfileSchema, validateAvatarFile } from '../utils/admin-account.schemas';
import styles from './admin-account-cards.module.css';

export interface ProfileAvatarCardProps {
    profile: AdminAccountProfileDto;
}

export const ProfileAvatarCard: React.FC<ProfileAvatarCardProps> = ({ profile }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [imageError, setImageError] = useState(false);
    const [prevPhotoUrl, setPrevPhotoUrl] = useState(profile.profilePhotoUrl);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    if (profile.profilePhotoUrl !== prevPhotoUrl) {
        setPrevPhotoUrl(profile.profilePhotoUrl);
        setImageError(false);
    }

    const [updateProfile, { isLoading: isSavingProfile }] = useUpdateOwnAdminProfileMutation();
    const [uploadPhoto, { isLoading: isUploadingPhoto }] = useUploadOwnAdminPhotoMutation();
    const [removePhoto, { isLoading: isRemovingPhoto }] = useRemoveOwnAdminPhotoMutation();

    const isPhotoBusy = isUploadingPhoto || isRemovingPhoto;
    const avatarInitial = profile.fullName.trim().charAt(0).toUpperCase() || 'A';

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<UpdateAdminProfilePayload>({
        resolver: zodResolver(updateAdminProfileSchema),
        defaultValues: { fullName: profile.fullName },
    });

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        if (!file) return;

        const validationError = validateAvatarFile(file);
        if (validationError) {
            setFeedback({ type: 'error', message: validationError });
            return;
        }

        setFeedback(null);
        try {
            await uploadPhoto(file).unwrap();
            setImageError(false);
            setFeedback({ type: 'success', message: 'Profile avatar uploaded cleanly.' });
        } catch (err: unknown) {
            setFeedback({ type: 'error', message: getErrorMessage(err, 'Failed to upload profile avatar.') });
        }
    };

    const handleRemovePhoto = async () => {
        setFeedback(null);
        try {
            await removePhoto().unwrap();
            setFeedback({ type: 'success', message: 'Profile avatar removed.' });
        } catch (err: unknown) {
            setFeedback({ type: 'error', message: getErrorMessage(err, 'Failed to remove profile avatar.') });
        }
    };

    const onSubmitProfile = async (values: UpdateAdminProfilePayload) => {
        setFeedback(null);
        try {
            const response = await updateProfile({ fullName: values.fullName.trim() }).unwrap();
            if (response.data) {
                reset({ fullName: response.data.fullName });
            }
            setFeedback({ type: 'success', message: 'Display name updated.' });
        } catch (err: unknown) {
            setFeedback({ type: 'error', message: getErrorMessage(err, 'Failed to update profile.') });
        }
    };

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Identity & Avatar</h2>
                    <p className={styles.cardSubtitle}>Manage your administrator display name and profile photo.</p>
                </div>
                <div className={styles.metaBadgesRow}>
                    <span className={styles.roleBadge}>{profile.role.replace(/_/g, ' ')}</span>
                    <span className={styles.statusBadge}>{profile.status}</span>
                </div>
            </div>

            {feedback && (
                <div className={feedback.type === 'error' ? styles.errorBanner : styles.successBanner}>
                    {feedback.message}
                </div>
            )}

            <div className={styles.avatarSection}>
                <div className={styles.avatarFrame} aria-label="Administrator avatar">
                    {profile.profilePhotoUrl && !imageError ? (
                        <img
                            src={profile.profilePhotoUrl}
                            alt={profile.fullName}
                            className={styles.avatarImage}
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <span>{avatarInitial}</span>
                    )}
                </div>

                <div className={styles.avatarActions}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept={ADMIN_ACCOUNT_BOUNDS.AVATAR_ACCEPT_ATTR}
                        className={styles.hiddenInput}
                        onChange={(e) => void handleFileSelect(e)}
                    />
                    <div className={styles.actionRow}>
                        <button
                            type="button"
                            className={styles.btnPrimary}
                            disabled={isPhotoBusy}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {isUploadingPhoto
                                ? 'Uploading...'
                                : profile.profilePhotoUrl
                                  ? 'Change Photo'
                                  : 'Upload Photo'}
                        </button>
                        {profile.profilePhotoUrl && (
                            <button
                                type="button"
                                className={styles.btnDanger}
                                disabled={isPhotoBusy}
                                onClick={() => void handleRemovePhoto()}
                            >
                                {isRemovingPhoto ? 'Removing...' : 'Remove Photo'}
                            </button>
                        )}
                    </div>
                    <span className={styles.helperText}>
                        Accepted: JPEG, PNG, WebP (max {ADMIN_ACCOUNT_BOUNDS.AVATAR_MAX_LABEL}).
                    </span>
                </div>
            </div>

            <div className={styles.metaInfoGrid}>
                <div className={styles.metaInfoItem}>
                    <span className={styles.label}>Email Address</span>
                    <span className={styles.metaInfoValue}>{profile.email}</span>
                </div>
                <div className={styles.metaInfoItem}>
                    <span className={styles.label}>Last Login</span>
                    <span className={styles.metaInfoValue}>
                        {formatAccountTimestamp(profile.lastLoginAt, 'Current session')}
                    </span>
                </div>
            </div>

            <div className={styles.permissionSection}>
                <span className={styles.label}>Assigned Permissions</span>
                <div className={styles.permissionPillsWrap}>
                    {profile.role === ADMIN_ROLES.SUPER_ADMIN ? (
                        <span className={styles.permissionPill}>All Platform Permissions (Super Admin)</span>
                    ) : profile.permissions.length > 0 ? (
                        profile.permissions.map((perm) => (
                            <span key={perm} className={styles.permissionPill}>
                                {perm}
                            </span>
                        ))
                    ) : (
                        <span className={styles.helperText}>No granular permissions assigned.</span>
                    )}
                </div>
            </div>

            <form className={styles.form} onSubmit={handleSubmit(onSubmitProfile)} noValidate>
                <div className={styles.fieldGroup}>
                    <label htmlFor="adminFullName" className={styles.label}>
                        Full Name
                    </label>
                    <input
                        id="adminFullName"
                        className={styles.input}
                        maxLength={ADMIN_ACCOUNT_BOUNDS.FULL_NAME_MAX_LENGTH}
                        disabled={isSavingProfile}
                        {...register('fullName')}
                    />
                    {errors.fullName && <span className={styles.fieldError}>{errors.fullName.message}</span>}
                </div>

                <div className={styles.footerRow}>
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        disabled={!isDirty || isSavingProfile}
                        onClick={() => {
                            setFeedback(null);
                            reset({ fullName: profile.fullName });
                        }}
                    >
                        Reset
                    </button>
                    <button type="submit" className={styles.btnPrimary} disabled={!isDirty || isSavingProfile}>
                        {isSavingProfile ? 'Saving...' : 'Save Name'}
                    </button>
                </div>
            </form>
        </section>
    );
};
