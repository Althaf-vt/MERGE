import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './profile-live.module.css';

export const ProfileLivePage = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [ctaHovered, setCtaHovered] = useState(false);

    const cardVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
                duration: 0.55,
                ease: EXPO_EASE,
                staggerChildren: shouldReduceMotion ? 0 : 0.07,
                delayChildren: shouldReduceMotion ? 0 : 0.08,
            },
        },
    };

    const itemVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.45, ease: SILK_EASE },
        },
    };

    return (
        <div className={styles.container}>
            <div className={styles.ambientViolet} aria-hidden="true" />
            <div className={styles.ambientRose} aria-hidden="true" />

            <motion.section
                className={styles.card}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                aria-labelledby="profile-live-title"
            >
                <motion.div
                    className={styles.emblemWrap}
                    variants={itemVariants}
                    whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                >
                    {!shouldReduceMotion && (
                        <motion.span
                            className={styles.emblemPulseRing}
                            aria-hidden="true"
                            animate={{ scale: [1, 1.36], opacity: [0.42, 0] }}
                            transition={{
                                duration: 2.8,
                                repeat: Infinity,
                                ease: SILK_EASE,
                            }}
                        />
                    )}
                    <div className={styles.emblemMedallion}>
                        <svg
                            className={styles.emblemSvg}
                            viewBox="0 0 48 48"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                        >
                            <motion.circle
                                cx="24"
                                cy="24"
                                r="18"
                                stroke="#6D28D9"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0, rotate: -35 }}
                                animate={{ pathLength: 1, rotate: 0 }}
                                transition={{ duration: 0.75, delay: 0.15, ease: EXPO_EASE }}
                            />
                            <motion.path
                                d="M16.5 24.5L21.5 29.5L32 18.5"
                                stroke="#6D28D9"
                                strokeWidth="2.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.45, delay: 0.42, ease: SILK_EASE }}
                            />
                        </svg>
                    </div>
                </motion.div>

                <motion.div className={styles.statusPill} variants={itemVariants}>
                    <span className={styles.statusDot} aria-hidden="true" />
                    <span>Profile saved</span>
                </motion.div>

                <motion.h1 id="profile-live-title" className={styles.title} variants={itemVariants}>
                    Your Profile is Live.
                </motion.h1>

                <motion.p className={styles.subtitle} variants={itemVariants}>
                    Your details are saved on the MERGE network. Complete a short behavioral interview with the Casting
                    Director to unlock tailored matches.
                </motion.p>

                <motion.div className={styles.nextStepBox} variants={itemVariants}>
                    <div className={styles.nextStepIcon} aria-hidden="true">
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
                            <path d="M19 3v4M21 5h-4" />
                        </svg>
                    </div>
                    <div className={styles.nextStepText}>
                        <span className={styles.nextStepTitle}>Next: Meet the Casting Director</span>
                        <span className={styles.nextStepDesc}>
                            A brief guided conversation to calibrate your compatibility
                        </span>
                    </div>
                </motion.div>

                <motion.div className={styles.actionGroup} variants={itemVariants}>
                    <motion.button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => navigate(APP_ROUTES.APP.CASTING_DIRECTOR)}
                        onMouseEnter={() => setCtaHovered(true)}
                        onMouseLeave={() => setCtaHovered(false)}
                        whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                    >
                        <span>Meet the Casting Director</span>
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
                        className={styles.secondaryBtn}
                        onClick={() => navigate(APP_ROUTES.PUBLIC.LANDING)}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                    >
                        Go to Home Page
                    </motion.button>
                </motion.div>

                <motion.div className={styles.trustNote} variants={itemVariants}>
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={styles.trustIcon}
                        aria-hidden="true"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="M9 12l2 2 4-4" />
                    </svg>
                    <span>Your profile is encrypted and private</span>
                </motion.div>
            </motion.section>
        </div>
    );
};
