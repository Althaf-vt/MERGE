import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePwaRegistration } from '../../../hooks/use-pwa-registration.hook';
import { SILK_EASE } from '../../motion';
import styles from './pwa-update-banner.module.css';

// Compact non-intrusive banner prompting users to refresh when a new
// Service Worker version is ready.
export const PwaUpdateBanner = () => {
    const { needRefresh, isUpdating, updateServiceWorker, dismissPrompt } = usePwaRegistration();
    const shouldReduceMotion = useReducedMotion();

    return (
        <AnimatePresence>
            {needRefresh && (
                <motion.aside
                    className={styles.banner}
                    role="status"
                    aria-live="polite"
                    aria-label="Application update available"
                    initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                    transition={{
                        duration: shouldReduceMotion ? 0 : 0.22,
                        ease: SILK_EASE,
                    }}
                >
                    <div className={styles.content}>
                        <p className={styles.title}>Update available</p>
                        <p className={styles.description}>A newer version of MERGE is ready.</p>
                    </div>
                    <div className={styles.actions}>
                        <button
                            type="button"
                            className={styles.dismissButton}
                            onClick={dismissPrompt}
                            disabled={isUpdating}
                            aria-label="Dismiss update prompt"
                        >
                            Later
                        </button>
                        <button
                            type="button"
                            className={styles.refreshButton}
                            onClick={() => void updateServiceWorker()}
                            disabled={isUpdating}
                        >
                            {isUpdating ? 'Updating...' : 'Refresh'}
                        </button>
                    </div>
                </motion.aside>
            )}
        </AnimatePresence>
    );
};
