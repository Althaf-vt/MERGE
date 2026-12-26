import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { setKycStep } from '../slices/kyc.slice';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { useSubmitFinalVerificationMutation } from '../api/kyc.api';
import styles from './review-verification.module.css';

const VERIFICATION_STEPS = [
    'Uploading documents',
    'Checking document details',
    'Matching your selfie',
    'Confirming liveness check',
    'Running security checks',
    'Finalizing verification',
] as const;

const PROMPT_LABEL_MAP: Record<string, string> = {
    BLINK: 'Blink Eyes',
    TURN_LEFT: 'Turn Left',
    TURN_RIGHT: 'Turn Right',
    SMILE: 'Natural Smile',
};

const formatPromptLabel = (prompt: string): string =>
    PROMPT_LABEL_MAP[prompt] ??
    prompt
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

export const ReviewVerification = () => {
    const dispatch = useAppDispatch();
    const shouldReduceMotion = useReducedMotion();
    const livenessResults = useAppSelector((state) => state.kyc.livenessResults);
    const [submitFinalVerification, { isLoading }] = useSubmitFinalVerificationMutation();

    const [consentChecked, setConsentChecked] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [modalStep, setModalStep] = useState(0);
    const [ctaHovered, setCtaHovered] = useState(false);

    useEffect(() => {
        if (!showModal) return;
        const interval = setInterval(() => {
            setModalStep((prev) => (prev < VERIFICATION_STEPS.length - 1 ? prev + 1 : prev));
        }, 850);
        return () => clearInterval(interval);
    }, [showModal]);

    const handleSubmit = async () => {
        if (!consentChecked) return;

        setShowModal(true);
        setModalStep(0);
        setError(null);

        try {
            const minVisualDelay = new Promise((resolve) => setTimeout(resolve, 4500));
            const [res] = await Promise.all([submitFinalVerification().unwrap(), minVisualDelay]);

            setModalStep(VERIFICATION_STEPS.length - 1);

            const verificationStatus = res.data?.status;
            setTimeout(() => {
                if (verificationStatus === 'APPROVED') {
                    dispatch(setKycStep('VERIFIED'));
                } else if (verificationStatus === 'UNDER_REVIEW') {
                    dispatch(setKycStep('UNDER_REVIEW'));
                } else {
                    dispatch(setKycStep('FAILED'));
                }
            }, 800);
        } catch (err: unknown) {
            setShowModal(false);
            setError(getErrorMessage(err, 'Failed to submit verification. Please try again.'));
        }
    };

    const leftVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.5,
                ease: EXPO_EASE,
                staggerChildren: shouldReduceMotion ? 0 : 0.06,
            },
        },
    };

    const itemVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: SILK_EASE },
        },
    };

    return (
        <>
            <Modal
                isOpen={showModal}
                onClose={() => {}}
                maxWidth={440}
                showCloseButton={false}
                closeOnBackdrop={false}
                closeOnEscape={false}
                disableClose
                ariaLabelledBy="review-modal-title"
            >
                <div className={styles.modalContent}>
                    <div className={styles.loaderIconWrapper}>
                        {!shouldReduceMotion && (
                            <motion.span
                                className={styles.modalPulseRing}
                                aria-hidden="true"
                                animate={{ scale: [1, 1.35], opacity: [0.42, 0] }}
                                transition={{ duration: 2.2, repeat: Infinity, ease: SILK_EASE }}
                            />
                        )}
                        <div className={styles.modalMedallion} aria-hidden="true">
                            <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6D28D9"
                                strokeWidth="1.9"
                            >
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                <path d="M9 12l2 2 4-4" />
                            </svg>
                        </div>
                    </div>

                    <h2 id="review-modal-title" className={styles.modalTitle}>
                        Verifying Your Identity
                    </h2>
                    <p className={styles.modalSubtitle}>Please wait while we securely process your submission.</p>

                    <div className={styles.modalProgressTrack} aria-hidden="true">
                        <motion.div
                            className={styles.modalProgressFill}
                            initial={{ scaleX: 0.12 }}
                            animate={{ scaleX: (modalStep + 1) / VERIFICATION_STEPS.length }}
                            transition={{ duration: 0.45, ease: SILK_EASE }}
                        />
                    </div>

                    <div className={styles.stepperContainer}>
                        {VERIFICATION_STEPS.map((step, idx) => {
                            const isCompleted = idx < modalStep;
                            const isActive = idx === modalStep;
                            const statusClass = isCompleted
                                ? styles.completed
                                : isActive
                                  ? styles.active
                                  : styles.pending;

                            return (
                                <div key={step} className={`${styles.stepperRow} ${statusClass}`}>
                                    {isActive && (
                                        <motion.span
                                            layoutId="review-modal-active-row"
                                            className={styles.modalActiveHighlight}
                                            transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                        />
                                    )}
                                    <div className={styles.stepIcon}>
                                        {isCompleted ? (
                                            <svg
                                                width="11"
                                                height="11"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="3"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                aria-hidden="true"
                                            >
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        ) : isActive ? (
                                            <span className={styles.stepSpinner} aria-hidden="true" />
                                        ) : (
                                            <span className={styles.stepDotPending} aria-hidden="true" />
                                        )}
                                    </div>
                                    <span className={styles.stepText}>{step}</span>
                                </div>
                            );
                        })}
                    </div>

                    <div className={styles.encryptionBadge}>
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>End-to-End Encrypted</span>
                    </div>
                </div>
            </Modal>

            <div className={styles.container}>
                <motion.div className={styles.introHeader} variants={leftVariants} initial="hidden" animate="visible">
                    <motion.div className={styles.stepPill} variants={itemVariants}>
                        <span className={styles.stepDotPill} aria-hidden="true" />
                        <span>Step 5 of 5</span>
                    </motion.div>

                    <motion.h1 className={styles.mainTitle} variants={itemVariants}>
                        Review Verification.
                    </motion.h1>
                    <motion.p className={styles.subtitle} variants={itemVariants}>
                        Everything looks good. Review your completed checks below before submitting.
                    </motion.p>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                key="review-error"
                                className={styles.errorBanner}
                                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                transition={{ duration: 0.22, ease: SILK_EASE }}
                                role="alert"
                            >
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                <motion.div className={styles.infoSection} variants={leftVariants} initial="hidden" animate="visible">
                    <motion.div className={styles.checklistCard} variants={itemVariants}>
                        <h3>Completed Steps</h3>
                        <div className={styles.checklistItem}>
                            <span className={styles.checkBadge} aria-hidden="true">
                                <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            </span>
                            <span>Document uploaded &amp; verified</span>
                        </div>
                        <div className={styles.checklistItem}>
                            <span className={styles.checkBadge} aria-hidden="true">
                                <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            </span>
                            <span>Live selfie captured</span>
                        </div>
                        <div className={styles.checklistItem}>
                            <span className={styles.checkBadge} aria-hidden="true">
                                <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            </span>
                            <span>Liveness check passed</span>
                        </div>
                    </motion.div>

                    <motion.div className={styles.securityCard} variants={itemVariants}>
                        <div className={styles.securityHeader}>
                            <span className={styles.securityShield} aria-hidden="true">
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#059669"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                    <path d="M9 12l2 2 4-4" />
                                </svg>
                            </span>
                            <h3>Your Information Is Protected</h3>
                        </div>
                        <ul className={styles.securityList}>
                            <li>Encrypted storage in transit &amp; at rest</li>
                            <li>Private verification, never shown publicly</li>
                            <li>Helps keep the MERGE community safe</li>
                        </ul>
                    </motion.div>
                </motion.div>

                <motion.div
                    className={styles.rightPanel}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.5, delay: shouldReduceMotion ? 0 : 0.08, ease: EXPO_EASE }}
                >
                    <div className={styles.summaryGrid}>
                        <motion.div
                            className={styles.summaryCard}
                            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.summaryTopRow}>
                                <div className={styles.medallion} aria-hidden="true">
                                    <svg
                                        width="19"
                                        height="19"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6D28D9"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                        <polyline points="14 2 14 8 20 8" />
                                        <line x1="16" y1="13" x2="8" y2="13" />
                                        <line x1="16" y1="17" x2="8" y2="17" />
                                    </svg>
                                </div>
                                <span className={styles.badgeSuccess}>Verified</span>
                            </div>
                            <div className={styles.summaryText}>
                                <span className={styles.summaryLabel}>Identity Document</span>
                                <span className={styles.summaryTitle}>Official e-KYC Document</span>
                            </div>
                        </motion.div>

                        <motion.div
                            className={styles.summaryCard}
                            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.summaryTopRow}>
                                <div className={styles.medallion} aria-hidden="true">
                                    <svg
                                        width="19"
                                        height="19"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6D28D9"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                        <circle cx="12" cy="7" r="4" />
                                    </svg>
                                </div>
                                <span className={styles.badgeSuccess}>Captured</span>
                            </div>
                            <div className={styles.summaryText}>
                                <span className={styles.summaryLabel}>Selfie Verification</span>
                                <span className={styles.summaryTitle}>Live Portrait Photo</span>
                            </div>
                        </motion.div>
                    </div>

                    <motion.div
                        className={styles.summaryCard}
                        whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                        transition={{ duration: 0.25, ease: SILK_EASE }}
                    >
                        <div className={styles.livenessHeader}>
                            <div className={styles.summaryText}>
                                <span className={styles.summaryLabel}>Liveness Verification</span>
                                <span className={styles.summaryTitle}>Presence Confirmed</span>
                            </div>
                            <span className={styles.badgeSuccess}>Passed</span>
                        </div>
                        <div className={styles.livenessGrid}>
                            {livenessResults.map((result, idx) => (
                                <div key={`${result.prompt}-${idx}`} className={styles.livenessItem}>
                                    <span className={styles.livenessCheck} aria-hidden="true">
                                        <svg
                                            width="11"
                                            height="11"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                    </span>
                                    <span>{formatPromptLabel(result.prompt)}</span>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    <label className={`${styles.consentCard} ${consentChecked ? styles.consentCardChecked : ''}`}>
                        <input
                            type="checkbox"
                            checked={consentChecked}
                            onChange={(e) => setConsentChecked(e.target.checked)}
                            className={styles.checkbox}
                        />
                        <span>
                            I confirm that the information and documents provided are accurate and belong to me.
                        </span>
                    </label>

                    <div className={styles.infoBanner}>
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#6D28D9"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={styles.infoIcon}
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="16" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                        <span>
                            Once submitted, your verification is processed automatically. Some submissions may require a
                            brief review.
                        </span>
                    </div>

                    <div className={styles.actionFooter}>
                        <motion.button
                            type="button"
                            onClick={() => void handleSubmit()}
                            className={styles.primaryBtn}
                            disabled={!consentChecked || isLoading}
                            onMouseEnter={() => setCtaHovered(true)}
                            onMouseLeave={() => setCtaHovered(false)}
                            whileHover={
                                !consentChecked || isLoading || shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }
                            }
                            whileTap={!consentChecked || isLoading || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                        >
                            <span>{isLoading ? 'Submitting Verification...' : 'Submit Verification'}</span>
                            {!isLoading && (
                                <motion.span
                                    className={styles.btnArrow}
                                    animate={shouldReduceMotion ? undefined : { x: ctaHovered ? 4 : 0 }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                    aria-hidden="true"
                                >
                                    <svg
                                        width="17"
                                        height="17"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                </motion.span>
                            )}
                        </motion.button>
                    </div>
                </motion.div>
            </div>
        </>
    );
};
