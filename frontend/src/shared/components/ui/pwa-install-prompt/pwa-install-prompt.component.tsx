import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePwaInstall } from '../../../hooks/use-pwa-install.hook';
import { EXPO_EASE } from '../../motion';
import styles from './pwa-install-prompt.module.css';

export interface PwaInstallPromptProps {
    hidden?: boolean;
}

/**
 * Compact on-screen prompt allowing users to install MERGE on desktop or mobile,
 * with iOS Safari Add-to-Home-Screen guidance when `beforeinstallprompt` is unavailable.
 */
export const PwaInstallPrompt = ({ hidden = false }: PwaInstallPromptProps) => {
    const { canInstall, isIosInstallable, isStandalone, isDismissed, promptInstall, dismissInstall } = usePwaInstall();
    const shouldReduceMotion = useReducedMotion();

    const shouldShow = !hidden && !isStandalone && !isDismissed && (canInstall || isIosInstallable);

    return (
        <AnimatePresence mode="wait">
            {shouldShow && (
                <motion.aside
                    className={styles.prompt}
                    role="region"
                    aria-label="Install MERGE application"
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
                    transition={
                        shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }
                    }
                >
                    <motion.div
                        className={styles.medallion}
                        aria-hidden="true"
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.04, ease: EXPO_EASE }}
                    >
                        <img src="/icons/icon-192x192.png" alt="" className={styles.medallionIcon} />
                    </motion.div>

                    <motion.div
                        className={styles.content}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.06, ease: EXPO_EASE }}
                    >
                        <p className={styles.title}>{canInstall ? 'Install MERGE' : 'Add MERGE to Home Screen'}</p>
                        <p className={styles.description}>
                            {canInstall
                                ? 'Open MERGE right from your desktop or home screen.'
                                : 'Tap Share, then "Add to Home Screen" to install.'}
                        </p>
                    </motion.div>

                    <div className={styles.actions}>
                        <motion.button
                            type="button"
                            className={styles.dismissButton}
                            onClick={dismissInstall}
                            aria-label="Dismiss install prompt"
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                        >
                            {canInstall ? 'Not now' : 'Got it'}
                        </motion.button>
                        {canInstall && (
                            <motion.button
                                type="button"
                                className={styles.installButton}
                                onClick={() => void promptInstall()}
                                whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                            >
                                Install
                            </motion.button>
                        )}
                    </div>
                </motion.aside>
            )}
        </AnimatePresence>
    );
};
