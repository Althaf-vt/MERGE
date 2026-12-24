import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../../shared/components/motion';
import type { CandidatePhotoGalleryProps } from '../../types/discovery.types';
import styles from './candidate-photo-gallery.module.css';

export const CandidatePhotoGallery: React.FC<CandidatePhotoGalleryProps> = ({
    displayName,
    photos,
    blurPhotos,
    matchScore,
    outnessLevel,
    isKycVerified,
    isPhotoVerified,
}) => {
    const [activeIndex, setActiveIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
    const [prevPhotos, setPrevPhotos] = useState(photos);
    const shouldReduceMotion = useReducedMotion();

    if (photos !== prevPhotos) {
        setPrevPhotos(photos);
        setActiveIndex(0);
        setFailedUrls({});
    }

    const safeName = displayName?.trim() || 'Member';
    const fallbackInitial = safeName.charAt(0).toUpperCase() || 'U';
    const hasPhotos = photos.length > 0;
    const currentUrl = hasPhotos ? photos[Math.min(activeIndex, photos.length - 1)] : null;
    const isCurrentFailed = Boolean(currentUrl && failedUrls[currentUrl]);

    const handleMarkFailed = (url: string) => {
        setFailedUrls((prev) => ({ ...prev, [url]: true }));
    };

    const handlePrev = () => {
        if (photos.length <= 1) return;
        setActiveIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
    };

    const handleNext = () => {
        if (photos.length <= 1) return;
        setActiveIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
    };

    return (
        <section className={styles.galleryWrapper} aria-label={`${safeName} photo gallery`}>
            <div className={styles.mainFrame}>
                {currentUrl && !isCurrentFailed ? (
                    <AnimatePresence mode="wait">
                        <motion.img
                            key={currentUrl}
                            src={currentUrl}
                            alt={`${safeName} photo ${activeIndex + 1}`}
                            className={`${styles.mainPhoto} ${blurPhotos ? styles.blurredPhoto : ''}`}
                            onError={() => handleMarkFailed(currentUrl)}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.02 }}
                            animate={{ opacity: 1, scale: blurPhotos ? 1.08 : 1 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: SILK_EASE }}
                        />
                    </AnimatePresence>
                ) : (
                    <div className={styles.photoFallback}>
                        <span className={styles.fallbackInitial}>{fallbackInitial}</span>
                        <span className={styles.fallbackText}>
                            {hasPhotos ? 'Photo unavailable' : 'No approved photos yet'}
                        </span>
                    </div>
                )}

                {/* Top Badges Strip */}
                <div className={styles.topBadgesStrip}>
                    <span className={styles.matchBadge}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                        <span>{matchScore}% Match</span>
                    </span>

                    {outnessLevel !== null && (
                        <span className={styles.outnessBadge} title="Outness level (1–5)">
                            <span>Outness: {outnessLevel}</span>
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                aria-hidden="true"
                            >
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        </span>
                    )}
                </div>

                {/* Privacy Blur Notice */}
                {blurPhotos && currentUrl && !isCurrentFailed && (
                    <div className={styles.blurNoticeBadge}>
                        <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            aria-hidden="true"
                        >
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Photos blurred by privacy settings</span>
                    </div>
                )}

                {/* Prev / Next Navigation Buttons */}
                {photos.length > 1 && (
                    <>
                        <button
                            type="button"
                            className={`${styles.navButton} ${styles.navPrev}`}
                            onClick={handlePrev}
                            aria-label="Previous photo"
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polyline points="15 18 9 12 15 6" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            className={`${styles.navButton} ${styles.navNext}`}
                            onClick={handleNext}
                            aria-label="Next photo"
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polyline points="9 18 15 12 9 6" />
                            </svg>
                        </button>
                    </>
                )}

                {/* Bottom Dots & Counter */}
                {hasPhotos && (
                    <div className={styles.bottomOverlay}>
                        {photos.length > 1 ? (
                            <div className={styles.dotsRow} role="tablist" aria-label="Photo pagination">
                                {photos.map((_, idx) => (
                                    <button
                                        key={`dot-${idx}`}
                                        type="button"
                                        role="tab"
                                        aria-selected={idx === activeIndex}
                                        aria-label={`View photo ${idx + 1}`}
                                        className={`${styles.dot} ${idx === activeIndex ? styles.dotActive : ''}`}
                                        onClick={() => setActiveIndex(idx)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <span />
                        )}

                        <span className={styles.counterBadge}>
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                aria-hidden="true"
                            >
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                            </svg>
                            <span>
                                {activeIndex + 1}/{photos.length}
                            </span>
                        </span>
                    </div>
                )}
            </div>

            {/* Thumbnail Strip & Verification Badges */}
            {photos.length > 1 && (
                <div className={styles.thumbnailStrip}>
                    {photos.map((url, idx) => (
                        <button
                            key={`thumb-${idx}`}
                            type="button"
                            className={`${styles.thumbButton} ${idx === activeIndex ? styles.thumbActive : ''}`}
                            onClick={() => setActiveIndex(idx)}
                            aria-label={`Select photo ${idx + 1}`}
                        >
                            {!failedUrls[url] ? (
                                <img
                                    src={url}
                                    alt={`${safeName} thumbnail ${idx + 1}`}
                                    className={`${styles.thumbImage} ${blurPhotos ? styles.blurredThumb : ''}`}
                                    onError={() => handleMarkFailed(url)}
                                />
                            ) : (
                                <span className={styles.thumbFallback}>{fallbackInitial}</span>
                            )}
                        </button>
                    ))}
                </div>
            )}

            {(isKycVerified || isPhotoVerified) && (
                <div className={styles.trustRow}>
                    {isKycVerified && (
                        <span className={styles.trustBadge}>
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                <polyline points="9 12 11 14 15 10" />
                            </svg>
                            <span>ID Verified</span>
                        </span>
                    )}
                    {isPhotoVerified && (
                        <span className={styles.trustBadge}>
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>Photo Verified</span>
                        </span>
                    )}
                </div>
            )}
        </section>
    );
};
