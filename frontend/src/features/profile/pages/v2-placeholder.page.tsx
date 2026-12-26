import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './v2-placeholder.module.css';

export const V2PlaceholderPage: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title={title}
                subtitle={subtitle}
                badge={
                    <span className={styles.statusBadge}>
                        <span className={styles.statusDot} aria-hidden="true" />
                        Coming Soon
                    </span>
                }
            />

            <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.01 : 0.32, ease: SILK_EASE }}
                className={styles.card}
            >
                <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.36, delay: 0.06, ease: EXPO_EASE }}
                    className={styles.iconBadge}
                    aria-hidden="true"
                >
                    <svg
                        width="26"
                        height="26"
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
                </motion.div>

                <h2 className={styles.cardTitle}>Arriving in Version 2.0</h2>
                <p className={styles.cardText}>
                    We&apos;re putting the finishing touches on this space so you can explore richer insights soon.
                </p>

                <motion.button
                    type="button"
                    onClick={() => navigate(APP_ROUTES.PROFILE.ACTIVITY)}
                    whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={styles.returnBtn}
                >
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span>Return to Activity</span>
                </motion.button>
            </motion.div>
        </div>
    );
};
