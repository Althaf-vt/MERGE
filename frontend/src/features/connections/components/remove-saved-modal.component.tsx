import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import type { PrivateListType } from '../../../shared/types/connections.types';
import styles from './remove-saved-modal.module.css';

interface RemoveSavedModalProps {
    isOpen: boolean;
    partnerName: string;
    listType: PrivateListType;
    isRemoving: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export const RemoveSavedModal: React.FC<RemoveSavedModalProps> = ({
    isOpen,
    partnerName,
    listType,
    isRemoving,
    onConfirm,
    onClose,
}) => {
    const [isHoveringConfirm, setIsHoveringConfirm] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    const listLabel = listType === 'SHORTLIST' ? 'Shortlist' : 'Review Later';

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isRemoving) {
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
    }, [isOpen, isRemoving, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="remove-modal-title">
                    <motion.div
                        className={styles.backdrop}
                        onClick={() => !isRemoving && onClose()}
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
                            disabled={isRemoving}
                            aria-label="Close modal"
                            whileHover={isRemoving || shouldReduceMotion ? undefined : { scale: 1.08 }}
                            whileTap={isRemoving || shouldReduceMotion ? undefined : { scale: 0.92 }}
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

                        {/* Meaningful Remove Profile Emblem */}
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
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <line x1="22" y1="11" x2="16" y2="11" />
                            </svg>
                        </motion.div>

                        <motion.div
                            className={styles.content}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.06, ease: SILK_EASE }}
                        >
                            <h3 id="remove-modal-title" className={styles.title}>
                                Remove {partnerName} from {listLabel}?
                            </h3>
                            <p className={styles.description}>
                                This removes <strong>{partnerName}</strong> from your {listLabel.toLowerCase()} list.
                            </p>
                            <p className={styles.infoNote}>You can still find them again in Discovery.</p>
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
                                disabled={isRemoving}
                                whileHover={isRemoving || shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={isRemoving || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Keep Saved
                            </motion.button>
                            <motion.button
                                type="button"
                                className={styles.confirmButton}
                                onClick={onConfirm}
                                disabled={isRemoving}
                                onMouseEnter={() => setIsHoveringConfirm(true)}
                                onMouseLeave={() => setIsHoveringConfirm(false)}
                                onFocus={() => setIsHoveringConfirm(true)}
                                onBlur={() => setIsHoveringConfirm(false)}
                                whileHover={isRemoving || shouldReduceMotion ? undefined : { y: -1, scale: 1.015 }}
                                whileTap={isRemoving || shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                {isRemoving ? 'Removing...' : 'Remove'}
                            </motion.button>
                        </motion.div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
