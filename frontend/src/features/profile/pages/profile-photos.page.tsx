import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { SkeletonCardGrid } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import {
    useGetProfileQuery,
    useRemoveProfilePhotoMutation,
    useSetPrimaryPhotoMutation,
    useUpdatePrivacySettingsMutation,
    useUploadProfilePhotoMutation,
} from '../api/profile.api';
import styles from './profile-photos.module.css';

export const ProfilePhotosPage: React.FC = () => {
    const shouldReduceMotion = useReducedMotion();
    const { data: profileResponse, isLoading, refetch: refetchProfile } = useGetProfileQuery();

    const photos = profileResponse?.data?.photos || [];
    const privacy = profileResponse?.data?.privacySettings;

    const [uploadPhoto, { isLoading: isUploading }] = useUploadProfilePhotoMutation();
    const [removePhoto, { isLoading: isRemoving }] = useRemoveProfilePhotoMutation();
    const [setPrimaryPhoto, { isLoading: isSettingPrimary }] = useSetPrimaryPhotoMutation();
    const [updatePrivacy, { isLoading: isUpdatingPrivacy }] = useUpdatePrivacySettingsMutation();

    const [photoToDelete, setPhotoToDelete] = useState<string | null>(null);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const maxPhotos = 6;
    const showEmptySlot = photos.length < maxPhotos;

    const stats = {
        approved: photos.filter((p) => p.status === 'APPROVED').length,
        pending: photos.filter((p) => p.status === 'PENDING').length,
        rejected: photos.filter((p) => p.status === 'REJECTED').length,
    };

    const uploadSelectedFile = async (file: File) => {
        try {
            await uploadPhoto(file).unwrap();
            await refetchProfile();
            toast.notify('Photo uploaded for verification.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to upload photo. Ensure your face is clearly visible.'), 'error');
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        await uploadSelectedFile(file);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (isUploading) return;
        const file = e.dataTransfer.files?.[0];
        if (file) {
            await uploadSelectedFile(file);
        }
    };

    const confirmRemove = async () => {
        if (!photoToDelete) return;
        try {
            await removePhoto(photoToDelete).unwrap();
            await refetchProfile();
            setPhotoToDelete(null);
            toast.notify('Photo removed.', 'info');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to remove photo.'), 'error');
        }
    };

    const handleSetPrimary = async (photoId: string, status: string) => {
        if (status !== 'APPROVED') {
            toast.notify('Only verified photos can be set as primary.', 'error');
            return;
        }
        try {
            await setPrimaryPhoto({ photoId }).unwrap();
            await refetchProfile();
            toast.notify('Primary photo updated.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to set primary photo.'), 'error');
        }
    };

    const isBlurEnabled = privacy?.blurPhotos ?? false;
    const isVisibilityEnabled = (privacy?.profileVisibility ?? 'VISIBLE') === 'VISIBLE';

    const handleTogglePrivacy = async (field: 'blurPhotos' | 'profileVisibility') => {
        if (isUpdatingPrivacy) return;
        try {
            const payload =
                field === 'blurPhotos'
                    ? { blurPhotos: !isBlurEnabled }
                    : {
                          profileVisibility: isVisibilityEnabled ? ('HIDDEN' as const) : ('VISIBLE' as const),
                      };

            await updatePrivacy(payload).unwrap();
            await refetchProfile();
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to update privacy settings.'), 'error');
        }
    };

    const CheckIcon = (
        <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <polyline points="20 6 9 17 4 12" />
        </svg>
    );

    const ClockIcon = (
        <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    );

    const XIcon = (
        <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    );

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title="Photos"
                actions={
                    <div className={styles.headerStats}>
                        <span className={styles.statPill}>
                            <span className={styles.statDotNeutral} aria-hidden="true" />
                            <strong>
                                {photos.length}/{maxPhotos}
                            </strong>{' '}
                            Photos
                        </span>
                        {stats.approved > 0 && (
                            <span className={styles.statPill}>
                                <span className={styles.statDotVerified} aria-hidden="true" />
                                <strong>{stats.approved}</strong> Verified
                            </span>
                        )}
                        {stats.pending > 0 && (
                            <span className={styles.statPill}>
                                <span className={styles.statDotPending} aria-hidden="true" />
                                <strong>{stats.pending}</strong> Verifying
                            </span>
                        )}
                        {stats.rejected > 0 && (
                            <span className={styles.statPill}>
                                <span className={styles.statDotRejected} aria-hidden="true" />
                                <strong>{stats.rejected}</strong> Rejected
                            </span>
                        )}
                    </div>
                }
            />

            <div className={styles.contentGrid}>
                <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: SILK_EASE }}
                    className={styles.mainColumn}
                >
                    <div className={styles.card}>
                        {isLoading ? (
                            <SkeletonCardGrid count={6} tone="brand" showAction={false} />
                        ) : (
                            <div className={styles.galleryGrid}>
                                <AnimatePresence initial={false}>
                                    {photos.map((photo, idx) => (
                                        <motion.div
                                            key={photo.id}
                                            layout
                                            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={
                                                shouldReduceMotion
                                                    ? { opacity: 0 }
                                                    : { opacity: 0, scale: 0.92, transition: { duration: 0.18 } }
                                            }
                                            transition={{
                                                duration: shouldReduceMotion ? 0.01 : 0.34,
                                                delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.24),
                                                ease: EXPO_EASE,
                                            }}
                                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                                            className={`${styles.photoItem} ${photo.isPrimary ? styles.primaryItem : ''}`}
                                        >
                                            <img
                                                src={photo.url}
                                                alt="Profile"
                                                className={`${styles.image} ${
                                                    photo.status !== 'APPROVED' ? styles.blurredImage : ''
                                                }`}
                                            />

                                            <div className={styles.badgeContainer}>
                                                {photo.isPrimary && (
                                                    <span className={`${styles.badge} ${styles.badgePrimary}`}>
                                                        Primary
                                                    </span>
                                                )}
                                                {photo.status === 'APPROVED' && (
                                                    <span className={`${styles.badge} ${styles.badgeVerified}`}>
                                                        {CheckIcon} Verified
                                                    </span>
                                                )}
                                                {photo.status === 'PENDING' && (
                                                    <span className={`${styles.badge} ${styles.badgePending}`}>
                                                        {ClockIcon} Verifying
                                                    </span>
                                                )}
                                                {photo.status === 'REJECTED' && (
                                                    <div className={styles.rejectedGroup}>
                                                        <span
                                                            className={`${styles.badge} ${styles.badgeRejected}`}
                                                            title={
                                                                photo.rejectionReason || 'Photo rejected during review'
                                                            }
                                                        >
                                                            {XIcon} Rejected
                                                        </span>
                                                        {photo.rejectionReason && (
                                                            <span
                                                                className={styles.rejectionReasonPill}
                                                                title={photo.rejectionReason}
                                                            >
                                                                {photo.rejectionReason}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className={styles.actionOverlay}>
                                                {!photo.isPrimary && photo.status === 'APPROVED' && (
                                                    <motion.button
                                                        type="button"
                                                        className={styles.actionBtnPrimary}
                                                        onClick={() => handleSetPrimary(photo.id, photo.status)}
                                                        disabled={isSettingPrimary}
                                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                                    >
                                                        Make Primary
                                                    </motion.button>
                                                )}
                                                <motion.button
                                                    type="button"
                                                    className={styles.actionBtnDelete}
                                                    onClick={() => setPhotoToDelete(photo.id)}
                                                    disabled={isRemoving}
                                                    aria-label="Remove photo"
                                                    whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                                                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                                >
                                                    {XIcon}
                                                </motion.button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>

                                {showEmptySlot && (
                                    <motion.div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => !isUploading && fileInputRef.current?.click()}
                                        onKeyDown={(e) => {
                                            if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
                                                e.preventDefault();
                                                fileInputRef.current?.click();
                                            }
                                        }}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setIsDraggingOver(true);
                                        }}
                                        onDragLeave={() => setIsDraggingOver(false)}
                                        onDrop={handleDrop}
                                        whileHover={shouldReduceMotion || isUploading ? undefined : { y: -2 }}
                                        whileTap={shouldReduceMotion || isUploading ? undefined : { scale: 0.98 }}
                                        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                                        className={`${styles.emptySlot} ${isDraggingOver ? styles.emptySlotActive : ''}`}
                                    >
                                        {isUploading ? (
                                            <div className={styles.uploadingState}>
                                                <div className={styles.uploadPulse} />
                                                <span className={styles.addText}>Uploading…</span>
                                            </div>
                                        ) : (
                                            <>
                                                <span className={styles.addIconBadge} aria-hidden="true">
                                                    +
                                                </span>
                                                <span className={styles.addText}>Upload Photo</span>
                                                <span className={styles.addLimits}>JPG, PNG, WEBP · Max 5MB</span>
                                            </>
                                        )}
                                    </motion.div>
                                )}
                            </div>
                        )}
                    </div>
                </motion.div>

                <motion.aside
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.32, delay: 0.05, ease: SILK_EASE }}
                    className={styles.sideColumn}
                >
                    <div className={styles.sideCard}>
                        <h3 className={styles.sideCardTitle}>Photo Privacy</h3>

                        <div className={styles.privacyGrid}>
                            <div className={styles.toggleRow}>
                                <span className={styles.toggleLabel}>Blur Photos Until Match</span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isBlurEnabled}
                                    aria-busy={isUpdatingPrivacy}
                                    aria-label="Blur Photos Until Match"
                                    disabled={isLoading}
                                    onClick={() => handleTogglePrivacy('blurPhotos')}
                                    className={`${styles.toggleSwitch} ${isBlurEnabled ? styles.toggleSwitchActive : ''}`}
                                >
                                    <motion.span
                                        className={styles.toggleKnob}
                                        initial={false}
                                        animate={{ x: isBlurEnabled ? 18 : 0 }}
                                        transition={
                                            shouldReduceMotion
                                                ? { duration: 0.01 }
                                                : { type: 'spring', stiffness: 400, damping: 34 }
                                        }
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>

                            <div className={styles.toggleRow}>
                                <span className={styles.toggleLabel}>Allow Full Photo Visibility</span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isVisibilityEnabled}
                                    aria-busy={isUpdatingPrivacy}
                                    aria-label="Allow Full Photo Visibility"
                                    disabled={isLoading}
                                    onClick={() => handleTogglePrivacy('profileVisibility')}
                                    className={`${styles.toggleSwitch} ${
                                        isVisibilityEnabled ? styles.toggleSwitchActive : ''
                                    }`}
                                >
                                    <motion.span
                                        className={styles.toggleKnob}
                                        initial={false}
                                        animate={{ x: isVisibilityEnabled ? 18 : 0 }}
                                        transition={
                                            shouldReduceMotion
                                                ? { duration: 0.01 }
                                                : { type: 'spring', stiffness: 400, damping: 34 }
                                        }
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.aside>
            </div>

            <input
                type="file"
                accept="image/jpeg, image/png, image/webp"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
            />

            <ConfirmModal
                isOpen={Boolean(photoToDelete)}
                title="Remove this photo?"
                description="This photo will be permanently removed from your profile gallery."
                tone="danger"
                cancelLabel="Keep Photo"
                confirmLabel="Remove"
                loadingLabel="Removing..."
                isConfirming={isRemoving}
                onConfirm={confirmRemove}
                onClose={() => !isRemoving && setPhotoToDelete(null)}
            />
        </div>
    );
};
