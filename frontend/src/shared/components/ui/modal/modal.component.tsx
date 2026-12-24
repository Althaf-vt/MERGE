import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../motion';
import styles from './modal.module.css';

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    size?: ModalSize;
    maxWidth?: number | string;
    showCloseButton?: boolean;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    disableClose?: boolean;
    ariaLabelledBy?: string;
    ariaDescribedBy?: string;
    ariaLabel?: string;
    className?: string;
}

/**
 * Shared animated modal shell for user-side dialogs.
 * Handles Escape key dismissal, body scroll locking, reduced motion,
 * and consistent spring enter/exit transitions.
 */
export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    children,
    size = 'sm',
    maxWidth,
    showCloseButton = true,
    closeOnBackdrop = true,
    closeOnEscape = true,
    disableClose = false,
    ariaLabelledBy,
    ariaDescribedBy,
    ariaLabel,
    className = '',
}) => {
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!isOpen || !closeOnEscape) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !disableClose) {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeOnEscape, disableClose, onClose]);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen]);

    const sizeClass = size === 'lg' ? styles.sizeLg : size === 'md' ? styles.sizeMd : styles.sizeSm;

    return (
        <AnimatePresence>
            {isOpen && (
                <div
                    className={styles.overlay}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={ariaLabelledBy}
                    aria-describedby={ariaDescribedBy}
                    aria-label={ariaLabel}
                >
                    <motion.div
                        className={styles.backdrop}
                        onClick={() => {
                            if (closeOnBackdrop && !disableClose) {
                                onClose();
                            }
                        }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                    />

                    <motion.div
                        className={`${styles.modalCard} ${sizeClass} ${className}`.trim()}
                        style={maxWidth ? { maxWidth } : undefined}
                        onClick={(e) => e.stopPropagation()}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
                        transition={
                            shouldReduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }
                        }
                    >
                        {showCloseButton && (
                            <motion.button
                                type="button"
                                className={styles.closeButton}
                                onClick={onClose}
                                disabled={disableClose}
                                aria-label="Close modal"
                                whileHover={disableClose || shouldReduceMotion ? undefined : { scale: 1.08 }}
                                whileTap={disableClose || shouldReduceMotion ? undefined : { scale: 0.92 }}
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
                        )}

                        {children}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
