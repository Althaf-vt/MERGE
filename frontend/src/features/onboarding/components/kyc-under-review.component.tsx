import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './kyc-outcome.module.css';

const RECEIVED_STEPS = ['Document Received', 'Selfie Received', 'Liveness Check Completed'] as const;

export const KycUnderReview = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [ctaHovered, setCtaHovered] = useState(false);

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
            aria-labelledby="kyc-review-title"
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
                <div className={styles.topMedallion} aria-hidden="true">
                    <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#6D28D9"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <circle cx="12" cy="14" r="3" />
                        <path d="M12 12.8v1.2l.8.8" />
                    </svg>
                </div>
            </motion.div>

            <motion.div className={styles.pillBadgeNeutral} variants={itemVariants}>
                <span className={styles.statusDotNeutral} aria-hidden="true" />
                <span>Manual Review Required</span>
            </motion.div>

            <motion.h1 id="kyc-review-title" className={styles.title} variants={itemVariants}>
                Verification Under Review
            </motion.h1>
            <motion.p className={styles.subtitle} variants={itemVariants}>
                Your submission is in. Our team is taking a closer look to finish verifying your account.
            </motion.p>

            <motion.div className={styles.card} variants={itemVariants}>
                <ul className={styles.stepperList}>
                    {RECEIVED_STEPS.map((label) => (
                        <li key={label}>
                            <span className={styles.stepperIconDone} aria-hidden="true">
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
                            <span>{label}</span>
                        </li>
                    ))}
                </ul>

                <div className={styles.divider} />

                <div className={styles.awaitingReview}>
                    <div className={styles.awaitingIcon} aria-hidden="true">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                    </div>
                    <div>
                        <h4>Awaiting Manual Review</h4>
                        <p>A specialist is assigned to review your case.</p>
                    </div>
                </div>
            </motion.div>

            <motion.div className={styles.infoBoxPurple} variants={itemVariants}>
                <div className={styles.infoIconBox} aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                </div>
                <div className={styles.infoContent}>
                    <h4>What Happens Next?</h4>
                    <p>Our specialists review submissions carefully to keep the MERGE community safe and authentic.</p>
                    <div className={styles.estimatedTime}>
                        <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>Estimated Review Time: 24–48 Hours</span>
                    </div>
                    <p className={styles.notificationNote}>
                        We'll notify you by email as soon as your review is complete.
                    </p>
                </div>
            </motion.div>

            <motion.div className={styles.actionGroup} variants={itemVariants}>
                <motion.button
                    type="button"
                    onClick={() => navigate(APP_ROUTES.PUBLIC.LANDING)}
                    className={styles.primaryBtn}
                    onMouseEnter={() => setCtaHovered(true)}
                    onMouseLeave={() => setCtaHovered(false)}
                    whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                >
                    <span>Go to Home Page</span>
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
