import React, { useEffect } from 'react';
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
                        transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                    />

                    <motion.div
                        className={styles.modalCard}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: SILK_EASE }}
                    >
                        {/* Warning Icon Halo */}
                        <div className={styles.iconCircle}>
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
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        </div>

                        <div className={styles.content}>
                            <h3 id="revoke-modal-title" className={styles.title}>
                                Revoke Match with {partnerName}?
                            </h3>
                            <p className={styles.description}>
                                This will remove <strong>{partnerName}</strong> from your active connections and close
                                your mutual conversation. This action cannot be undone.
                            </p>
                        </div>

                        <div className={styles.actions}>
                            <button
                                type="button"
                                className={styles.cancelButton}
                                onClick={onClose}
                                disabled={isRevoking}
                            >
                                Keep Match
                            </button>
                            <button
                                type="button"
                                className={styles.revokeButton}
                                onClick={onConfirm}
                                disabled={isRevoking}
                            >
                                {isRevoking ? (
                                    <>
                                        <span className={styles.spinner} />
                                        <span>Revoking...</span>
                                    </>
                                ) : (
                                    <span>Revoke Match</span>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
