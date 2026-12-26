import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { setKycStep, resetKyc } from '../slices/kyc.slice';
import styles from './kyc-outcome.module.css';

const RETRY_TIPS = [
    'Clear image without glare',
    'Good, natural lighting',
    'Face centered in frame',
    'Valid, unexpired document',
] as const;

export const KycFailed = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();

    const errorReason = useAppSelector((state) =>
        state.kyc.extractedData?.legalName ? 'Verification criteria not met' : 'Document image unclear',
    );
    const errorDetail =
        errorReason === 'Document image unclear'
            ? 'The document file or image was unclear. Please make sure all text and your photo are clearly legible.'
            : 'We could not verify your identity with the submitted details. Please check that your documents match your real identity.';

    const handleRetry = () => {
        dispatch(resetKyc());
        dispatch(setKycStep('DOCUMENT_UPLOAD'));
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
            aria-labelledby="kyc-failed-title"
        >
            <motion.div className={styles.topMedallionWrap} variants={itemVariants}>
                <div className={`${styles.topMedallion} ${styles.topMedallionError}`} aria-hidden="true">
                    <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#DC2626"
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

            <motion.div className={styles.pillBadgeError} variants={itemVariants}>
                <span>Verification Failed</span>
            </motion.div>

            <motion.h1 id="kyc-failed-title" className={styles.title} variants={itemVariants}>
                Verification Unsuccessful.
            </motion.h1>
            <motion.p className={styles.subtitle} variants={itemVariants}>
                We couldn't complete your verification. Review the details below and try again.
            </motion.p>

            <motion.div className={styles.card} variants={itemVariants}>
                <div className={styles.errorReasonHeader}>
                    <div className={styles.errorIconBox} aria-hidden="true">
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#DC2626"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="12" y1="11" x2="12" y2="15" />
                            <line x1="12" y1="18" x2="12.01" y2="18" />
                        </svg>
                    </div>
                    <div>
                        <h3 className={styles.errorTitle}>{errorReason}</h3>
                        <p className={styles.errorDescription}>{errorDetail}</p>
                    </div>
                </div>
            </motion.div>

            <motion.div className={styles.infoBoxGrey} variants={itemVariants}>
                <h4 className={styles.tipsTitle}>
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#6D28D9"
                        strokeWidth="2"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    <span>Tips Before Retrying</span>
                </h4>
                <ul className={styles.tipsList}>
                    {RETRY_TIPS.map((tip) => (
                        <li key={tip}>
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={styles.tipCheck}
                                aria-hidden="true"
                            >
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>{tip}</span>
                        </li>
                    ))}
                </ul>
            </motion.div>

            <motion.div className={styles.actionGroup} variants={itemVariants}>
                <motion.button
                    type="button"
                    onClick={handleRetry}
                    className={styles.primaryBtn}
                    whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                >
                    <span>Retry Verification</span>
                </motion.button>
                <motion.button
                    type="button"
                    onClick={() => navigate(`${APP_ROUTES.SUPPORT.CENTER}?hintCategory=KYC_VERIFICATION`)}
                    className={styles.ghostBtn}
                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                >
                    Contact Support
                </motion.button>
            </motion.div>
        </motion.section>
    );
};
