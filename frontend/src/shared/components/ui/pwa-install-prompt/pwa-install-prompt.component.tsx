import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePwaInstall } from '../../../hooks/use-pwa-install.hook';
import { SILK_EASE } from '../../motion';
import styles from './pwa-install-prompt.module.css';

export interface PwaInstallPromptProps {
    hidden?: boolean;
}

// Compact on-screen prompt allowing users to install MERGE on desktop or mobile,
// with iOS Safari Add-to-Home-Screen guidance when `beforeinstallprompt` is unavailable.
export const PwaInstallPrompt = ({ hidden = false }: PwaInstallPromptProps) => {
    const { canInstall, isIosInstallable, isStandalone, isDismissed, promptInstall, dismissInstall } = usePwaInstall();
    const shouldReduceMotion = useReducedMotion();

    const shouldShow = !hidden && !isStandalone && !isDismissed && (canInstall || isIosInstallable);

    return (
        <AnimatePresence>
            {shouldShow && (
                <motion.aside
                    className={styles.prompt}
                    role="region"
                    aria-label="Install MERGE application"
                    initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                    transition={{
                        duration: shouldReduceMotion ? 0 : 0.22,
                        ease: SILK_EASE,
                    }}
                >
                    <div className={styles.content}>
                        <p className={styles.title}>{canInstall ? 'Install MERGE' : 'Add MERGE to Home Screen'}</p>
                        <p className={styles.description}>
                            {canInstall
                                ? 'Get quick app-like access from your desktop or home screen.'
                                : 'Tap Share, then "Add to Home Screen" to install.'}
                        </p>
                    </div>
                    <div className={styles.actions}>
                        <button
                            type="button"
                            className={styles.dismissButton}
                            onClick={dismissInstall}
                            aria-label="Dismiss install prompt"
                        >
                            {canInstall ? 'Not now' : 'Got it'}
                        </button>
                        {canInstall && (
                            <button type="button" className={styles.installButton} onClick={() => void promptInstall()}>
                                Install
                            </button>
                        )}
                    </div>
                </motion.aside>
            )}
        </AnimatePresence>
    );
};
