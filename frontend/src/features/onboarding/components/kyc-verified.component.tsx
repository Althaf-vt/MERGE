import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './kyc-outcome.module.css';

const VERIFIED_CHECKS = [
    'Document Verified',
    'Face Match Passed',
    'Liveness Passed',
    'Security Checks Passed',
] as const;

export const KycVerified = () => {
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
            aria-labelledby="kyc-verified-title"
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
                <div className={styles.topMedallion}>
                    <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                        <motion.circle
                            cx="18"
                            cy="18"
                            r="13"
                            stroke="#6D28D9"
                            strokeWidth="2"
                            initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.65, delay: 0.1, ease: EXPO_EASE }}
                        />
                        <motion.path
                            d="M12.5 18.5L16.2 22.2L24 14"
                            stroke="#6D28D9"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.4, delay: 0.35, ease: SILK_EASE }}
                        />
                    </svg>
                </div>
            </motion.div>

            <motion.div className={styles.pillBadgeSuccess} variants={itemVariants}>
                <span className={styles.statusDot} aria-hidden="true" />
                <span>Verification Complete</span>
            </motion.div>

            <motion.h1 id="kyc-verified-title" className={styles.title} variants={itemVariants}>
                Identity Verified.
            </motion.h1>
            <motion.p className={styles.subtitle} variants={itemVariants}>
                Your identity is confirmed. You're ready to build your MERGE profile and begin your journey.
            </motion.p>

            <motion.div className={styles.card} variants={itemVariants}>
                <ul className={styles.checklistGrid}>
                    {VERIFIED_CHECKS.map((label) => (
                        <li key={label}>
                            <span className={styles.checkCircle} aria-hidden="true">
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
            </motion.div>

            <motion.div className={styles.infoBoxGrey} variants={itemVariants}>
                <p>Your profile is now cleared for onboarding. Let's set up your persona so we can introduce you.</p>
            </motion.div>

            <motion.div className={styles.actionGroup} variants={itemVariants}>
                <motion.button
                    type="button"
                    onClick={() => navigate(APP_ROUTES.ONBOARDING.PROFILE)}
                    className={styles.primaryBtn}
                    onMouseEnter={() => setCtaHovered(true)}
                    onMouseLeave={() => setCtaHovered(false)}
                    whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                >
                    <span>Build Your Persona</span>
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
            </motion.div>
        </motion.section>
    );
};
