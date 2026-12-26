import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../../shared/components/ui/modal/modal.component';
import { formatCurrencyDisplay } from '../../utils/currency.util';
import type { PaymentSuccessModalProps } from '../../types/billing.types';
import styles from './payment-success-modal.module.css';

export const PaymentSuccessModal: React.FC<PaymentSuccessModalProps> = ({
    isOpen,
    onClose,
    itemName,
    amountFormatted,
    referenceId,
    isSubscription = false,
    onPrimaryAction,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const [copied, setCopied] = useState(false);

    const handleCopyReference = () => {
        if (!referenceId) return;
        navigator.clipboard.writeText(referenceId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handlePrimaryClick = () => {
        if (onPrimaryAction) {
            onPrimaryAction();
        } else {
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="sm" ariaLabel="Payment successful">
            <div className={styles.content}>
                <div className={styles.iconWrapper} aria-hidden="true">
                    <svg
                        width="30"
                        height="30"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <motion.polyline
                            points="20 6 9 17 4 12"
                            initial={shouldReduceMotion ? false : { pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.45, delay: 0.1 }}
                        />
                    </svg>
                </div>

                <h2 className={styles.title}>Payment Successful</h2>
                <p className={styles.subtitle}>
                    {isSubscription
                        ? 'Your account has been upgraded to Premium. Your benefits are active immediately.'
                        : 'Your credits have been added to your balance and are ready for Priority Introductions.'}
                </p>

                <div className={styles.summaryCard}>
                    <div className={styles.summaryRow}>
                        <span className={styles.summaryLabel}>{itemName}</span>
                        {amountFormatted && (
                            <span className={styles.summaryPrice}>{formatCurrencyDisplay(amountFormatted)}</span>
                        )}
                    </div>
                    {referenceId && (
                        <div className={styles.referenceRow}>
                            <span>
                                Reference: <span className={styles.referenceCode}>{referenceId}</span>
                            </span>
                            <button type="button" className={styles.copyButton} onClick={handleCopyReference}>
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    )}
                </div>

                <motion.button
                    type="button"
                    className={styles.primaryButton}
                    onClick={handlePrimaryClick}
                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                >
                    Done
                </motion.button>
            </div>
        </Modal>
    );
};
