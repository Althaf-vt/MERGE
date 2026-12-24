import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import styles from './cancel-request-modal.module.css';

interface CancelRequestModalProps {
    isOpen: boolean;
    partnerName: string;
    isCancelling: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export const CancelRequestModal: React.FC<CancelRequestModalProps> = ({
    isOpen,
    partnerName,
    isCancelling,
    onConfirm,
    onClose,
}) => {
    const [isHoveringConfirm, setIsHoveringConfirm] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isCancelling) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, isCancelling, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="cancel-modal-title">
                    <motion.div
                        className={styles.backdrop}
                        onClick={() => !isCancelling && onClose()}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                    />

                    <motion.div
                        className={styles.modalCard}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
                        transition={
                            shouldReduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }
                        }
                    >
                        <motion.button
                            type="button"
                            className={styles.closeButton}
                            onClick={onClose}
                            disabled={isCancelling}
                            aria-label="Close modal"
                            whileHover={isCancelling || shouldReduceMotion ? undefined : { scale: 1.08 }}
                            whileTap={isCancelling || shouldReduceMotion ? undefined : { scale: 0.92 }}
                        >
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </motion.button>

                        {/* Meaningful Withdraw Emblem */}
                        <motion.div
                            className={`${styles.iconCircle} ${isHoveringConfirm ? styles.iconCircleActive : ''}`}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
                            animate={{
                                opacity: 1,
                                scale: isHoveringConfirm && !shouldReduceMotion ? 1.08 : 1,
                            }}
                            transition={
                                shouldReduceMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 380, damping: 24, delay: 0.04 }
                            }
                        >
                            <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M9 14 4 9l5-5" />
                                <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
                            </svg>
                        </motion.div>

                        <motion.div
                            className={styles.content}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.06, ease: SILK_EASE }}
                        >
                            <h3 id="cancel-modal-title" className={styles.title}>
                                Cancel request to {partnerName}?
                            </h3>
                            <p className={styles.description}>
                                This withdraws your pending connection request to <strong>{partnerName}</strong>.
                            </p>
                            <p className={styles.infoNote}>You can still connect again later from Discovery.</p>
                        </motion.div>

                        <motion.div
                            className={styles.actions}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.1, ease: SILK_EASE }}
                        >
                            <motion.button
                                type="button"
                                className={styles.keepButton}
                                onClick={onClose}
                                disabled={isCancelling}
                                whileHover={isCancelling || shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={isCancelling || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Keep Request
                            </motion.button>
                            <motion.button
                                type="button"
                                className={styles.confirmButton}
                                onClick={onConfirm}
                                disabled={isCancelling}
                                onMouseEnter={() => setIsHoveringConfirm(true)}
                                onMouseLeave={() => setIsHoveringConfirm(false)}
                                onFocus={() => setIsHoveringConfirm(true)}
                                onBlur={() => setIsHoveringConfirm(false)}
                                whileHover={isCancelling || shouldReduceMotion ? undefined : { y: -1, scale: 1.015 }}
                                whileTap={isCancelling || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                {isCancelling ? 'Cancelling...' : 'Cancel Request'}
                            </motion.button>
                        </motion.div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
