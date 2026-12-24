import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import styles from './revoke-match-modal.module.css';
import type { RevokeMatchModalProps } from '../types/connections.types';

export const RevokeMatchModal: React.FC<RevokeMatchModalProps> = ({
    isOpen,
    partnerName,
    isRevoking,
    onConfirm,
    onClose,
}) => {
    const [isHoveringRevoke, setIsHoveringRevoke] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    // Close on Escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isRevoking) {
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
    }, [isOpen, isRevoking, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="revoke-modal-title">
                    <motion.div
                        className={styles.backdrop}
                        onClick={() => !isRevoking && onClose()}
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
                            disabled={isRevoking}
                            aria-label="Close modal"
                            whileHover={isRevoking || shouldReduceMotion ? undefined : { scale: 1.08 }}
                            whileTap={isRevoking || shouldReduceMotion ? undefined : { scale: 0.92 }}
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

                        {/* Meaningful Unmatch Emblem */}
                        <motion.div
                            className={`${styles.iconCircle} ${isHoveringRevoke ? styles.iconCircleActive : ''}`}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
                            animate={{
                                opacity: 1,
                                scale: isHoveringRevoke && !shouldReduceMotion ? 1.08 : 1,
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
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <line x1="17" y1="8" x2="22" y2="13" />
                                <line x1="22" y1="8" x2="17" y2="13" />
                            </svg>
                        </motion.div>

                        <motion.div
                            className={styles.content}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.06, ease: SILK_EASE }}
                        >
                            <h3 id="revoke-modal-title" className={styles.title}>
                                Revoke match with {partnerName}?
                            </h3>
                            <p className={styles.description}>
                                This removes <strong>{partnerName}</strong> from your active connections and closes your
                                mutual conversation.
                            </p>
                            <p className={styles.warningNote}>This action cannot be undone.</p>
                        </motion.div>

                        <motion.div
                            className={styles.actions}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.1, ease: SILK_EASE }}
                        >
                            <motion.button
                                type="button"
                                className={styles.cancelButton}
                                onClick={onClose}
                                disabled={isRevoking}
                                whileHover={isRevoking || shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={isRevoking || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Keep Match
                            </motion.button>
                            <motion.button
                                type="button"
                                className={styles.revokeButton}
                                onClick={onConfirm}
                                disabled={isRevoking}
                                onMouseEnter={() => setIsHoveringRevoke(true)}
                                onMouseLeave={() => setIsHoveringRevoke(false)}
                                onFocus={() => setIsHoveringRevoke(true)}
                                onBlur={() => setIsHoveringRevoke(false)}
                                whileHover={isRevoking || shouldReduceMotion ? undefined : { y: -1, scale: 1.015 }}
                                whileTap={isRevoking || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                {isRevoking ? 'Revoking...' : 'Revoke Match'}
                            </motion.button>
                        </motion.div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
