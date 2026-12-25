import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import type { ActiveSessionBannerProps } from '../types/scene-partner.types';
import styles from './active-session-banner.module.css';

export const ActiveSessionBanner: React.FC<ActiveSessionBannerProps> = ({
    session,
    onResume,
    onEnd,
    isEnding = false,
}) => {
    const isPaused = session.status === 'PAUSED';
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.aside
            className={styles.banner}
            aria-label="Ongoing simulation banner"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: SILK_EASE }}
        >
            <div className={styles.leftSection}>
                <div className={styles.iconWrapper} aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />
                    </svg>
                </div>
                <div className={styles.textContent}>
                    <div className={styles.titleRow}>
                        <h4 className={styles.scenarioTitle}>{session.scenarioTitle}</h4>
                        <span
                            className={`${styles.statusBadge} ${isPaused ? styles.statusPaused : styles.statusActive}`}
                        >
                            {isPaused ? 'Paused' : 'In Progress'}
                        </span>
                    </div>
                    <p className={styles.subtitle}>
                        {session.turnCount} {session.turnCount === 1 ? 'turn' : 'turns'} taken. Pick up where you left
                        off.
                    </p>
                </div>
            </div>

            <div className={styles.actions}>
                <motion.button
                    type="button"
                    className={styles.endButton}
                    onClick={onEnd}
                    disabled={isEnding}
                    whileHover={shouldReduceMotion || isEnding ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion || isEnding ? undefined : { scale: 0.96 }}
                >
                    {isEnding ? 'Ending...' : 'End Session'}
                </motion.button>
                <motion.button
                    type="button"
                    className={styles.resumeButton}
                    onClick={onResume}
                    whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    <span>Resume Practice</span>
                </motion.button>
            </div>
        </motion.aside>
    );
};
