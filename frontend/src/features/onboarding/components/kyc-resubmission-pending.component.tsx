import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { updateUser } from '../../auth/slices/auth.slice';
import { useResetKycResubmissionMutation } from '../api/kyc.api';
import styles from './kyc-resubmission-pending.module.css';

const REASON_LABELS: Record<string, string> = {
    UPLOAD_CORRECT_DOCUMENT: 'Upload Correct Document',
    COUNTRY_SELECTION_CORRECTION: 'Country Selection Correction',
    RETAKE_SELFIE: 'Retake Live Selfie',
    RETRY_LIVENESS_VERIFICATION: 'Retry Liveness Verification',
    OTHER: 'Other Verification Issue',
};

export const KycResubmissionPending: React.FC = () => {
    const dispatch = useAppDispatch();
    const shouldReduceMotion = useReducedMotion();
    const user = useAppSelector((state) => state.auth.user);
    const [resetKyc, { isLoading }] = useResetKycResubmissionMutation();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [ctaHovered, setCtaHovered] = useState(false);

    const kyc = user?.kycVerification;
    const reasons = kyc?.resubmissionReasons || [];
    const reviewerMessage = kyc?.resubmissionMessage;

    const hasDocIssue = reasons.some((r) => r === 'UPLOAD_CORRECT_DOCUMENT' || r === 'COUNTRY_SELECTION_CORRECTION');
    const hasBiometricIssue = reasons.some((r) => r === 'RETAKE_SELFIE' || r === 'RETRY_LIVENESS_VERIFICATION');
    const isBothOrGeneral =
        (hasDocIssue && hasBiometricIssue) || reasons.includes('OTHER') || (!hasDocIssue && !hasBiometricIssue);

    const isDocReset = hasDocIssue || isBothOrGeneral;
    const isBiometricReset = hasBiometricIssue || isBothOrGeneral;

    const handleProceed = async () => {
        try {
            setErrorMessage(null);
            const response = await resetKyc().unwrap();
            if (response.data) {
                dispatch(updateUser(response.data));
            }
        } catch (err: unknown) {
            setErrorMessage(getErrorMessage(err, 'Failed to reset verification. Please try again.'));
        }
    };

    const cardVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
                duration: 0.5,
                ease: EXPO_EASE,
                staggerChildren: shouldReduceMotion ? 0 : 0.06,
            },
        },
    };

    const itemVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: SILK_EASE },
        },
    };

    return (
        <motion.section
            className={styles.wrapper}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            aria-labelledby="kyc-resubmit-title"
        >
            <motion.div className={styles.topMedallionWrap} variants={itemVariants}>
                {!shouldReduceMotion && (
                    <motion.span
                        className={styles.pulseRing}
                        aria-hidden="true"
                        animate={{ scale: [1, 1.35], opacity: [0.42, 0] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: SILK_EASE }}
                    />
                )}
                <div className={styles.topIconCircle} aria-hidden="true">
                    <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                </div>
            </motion.div>

            <motion.div className={styles.pillBadgeWarning} variants={itemVariants}>
                <span className={styles.warningDot} aria-hidden="true" />
                <span>Changes Requested by Reviewer</span>
            </motion.div>

            <motion.h1 id="kyc-resubmit-title" className={styles.title} variants={itemVariants}>
                Update Required
            </motion.h1>
            <motion.p className={styles.subtitle} variants={itemVariants}>
                Our team reviewed your submission and needs a quick update to finish verifying your account.
            </motion.p>

            {reviewerMessage && (
                <motion.div className={styles.reviewerCallout} variants={itemVariants}>
                    <div className={styles.reviewerCalloutHeader}>
                        <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            aria-hidden="true"
                        >
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                        <span>Note from Specialist</span>
                    </div>
                    <p className={styles.reviewerMessageText}>"{reviewerMessage}"</p>
                </motion.div>
            )}

            {reasons.length > 0 && (
                <motion.div className={styles.reasonsContainer} variants={itemVariants}>
                    {reasons.map((reason) => (
                        <span key={reason} className={styles.reasonTag}>
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <line x1="15" y1="9" x2="9" y2="15" />
                                <line x1="9" y1="9" x2="15" y2="15" />
                            </svg>
                            <span>{REASON_LABELS[reason] || reason}</span>
                        </span>
                    ))}
                </motion.div>
            )}

            <motion.div className={styles.pillarsGrid} variants={itemVariants}>
                <motion.div
                    className={`${styles.pillarCard} ${isDocReset ? styles.pillarCardReset : styles.pillarCardPreserved}`}
                    whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                    transition={{ duration: 0.25, ease: SILK_EASE }}
                >
                    <div
                        className={`${styles.pillarIconCircle} ${isDocReset ? styles.iconCircleAmber : styles.iconCircleGreen}`}
                        aria-hidden="true"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                    </div>
                    <h3 className={styles.pillarTitle}>Government ID</h3>
                    <p className={styles.pillarSubtitle}>Official Identity Document</p>
                    <span
                        className={`${styles.statusBadge} ${isDocReset ? styles.badgeNeedsAction : styles.badgePreserved}`}
                    >
                        {isDocReset ? 'Action Needed' : 'Approved & Preserved'}
                    </span>
                </motion.div>

                <motion.div
                    className={`${styles.pillarCard} ${isBiometricReset ? styles.pillarCardReset : styles.pillarCardPreserved}`}
                    whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                    transition={{ duration: 0.25, ease: SILK_EASE }}
                >
                    <div
                        className={`${styles.pillarIconCircle} ${isBiometricReset ? styles.iconCircleAmber : styles.iconCircleGreen}`}
                        aria-hidden="true"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                        </svg>
                    </div>
                    <h3 className={styles.pillarTitle}>Biometric Verification</h3>
                    <p className={styles.pillarSubtitle}>Live Selfie &amp; Liveness Check</p>
                    <span
                        className={`${styles.statusBadge} ${isBiometricReset ? styles.badgeNeedsAction : styles.badgePreserved}`}
                    >
                        {isBiometricReset ? 'Action Needed' : 'Approved & Preserved'}
                    </span>
                </motion.div>
            </motion.div>

            <motion.div className={styles.guidanceBox} variants={itemVariants}>
                <div className={styles.guidanceIcon} aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                </div>
                <p className={styles.guidanceText}>
                    {!isBothOrGeneral && !isDocReset ? (
                        <>
                            <strong>Your government document is approved.</strong> You only need to retake your live
                            selfie and liveness check.
                        </>
                    ) : !isBothOrGeneral && !isBiometricReset ? (
                        <>
                            <strong>Your selfie and liveness check are approved.</strong> You only need to re-upload
                            your government document.
                        </>
                    ) : (
                        <>
                            <strong>Both steps need an update.</strong> Please re-upload your document and retake your
                            selfie and liveness check.
                        </>
                    )}
                </p>
            </motion.div>

            <AnimatePresence>
                {errorMessage && (
                    <motion.div
                        key="resubmit-error"
                        className={styles.errorAlert}
                        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22, ease: SILK_EASE }}
                        role="alert"
                    >
                        {errorMessage}
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.div className={styles.actionGroup} variants={itemVariants}>
                <motion.button
                    type="button"
                    onClick={() => void handleProceed()}
                    disabled={isLoading}
                    className={styles.primaryBtn}
                    onMouseEnter={() => setCtaHovered(true)}
                    onMouseLeave={() => setCtaHovered(false)}
                    whileHover={isLoading || shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={isLoading || shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                >
                    {isLoading ? (
                        <>
                            <span className={styles.spinner} aria-hidden="true" />
                            <span>Resetting Verification...</span>
                        </>
                    ) : (
                        <>
                            <span>Proceed to Update Verification</span>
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
                        </>
                    )}
                </motion.button>
            </motion.div>
        </motion.section>
    );
};
