import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../../shared/components/ui/modal/modal.component';
import styles from './payment-failed-modal.module.css';
import type { PaymentFailedModalProps } from '../../types/billing.types';

export const PaymentFailedModal: React.FC<PaymentFailedModalProps> = ({ isOpen, onClose, errorMessage, onRetry }) => {
    const shouldReduceMotion = useReducedMotion();

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="sm" ariaLabel="Payment declined">
            <div className={styles.content}>
                <div className={styles.iconWrapper} aria-hidden="true">
                    <svg
                        width="28"
                        height="28"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                        <line x1="2" y1="2" x2="22" y2="22" />
                    </svg>
                </div>

                <h2 className={styles.title}>Payment Declined</h2>
                <p className={styles.subtitle}>
                    {errorMessage || 'Your bank or card issuer declined the transaction. No charges were made.'}
                </p>

                <div className={styles.actionsContainer}>
                    {onRetry && (
                        <motion.button
                            type="button"
                            className={styles.primaryButton}
                            onClick={onRetry}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        >
                            Try a Different Payment Method
                        </motion.button>
                    )}
                    <motion.button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={onClose}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    >
                        Close
                    </motion.button>
                </div>
            </div>
        </Modal>
    );
};
