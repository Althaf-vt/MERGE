import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../../shared/components/motion';
import { formatCurrencyDisplay } from '../../utils/currency.util';
import type { CheckoutSummaryCardProps } from '../../types/billing.types';
import styles from './checkout-summary-card.module.css';

export const CheckoutSummaryCard: React.FC<CheckoutSummaryCardProps> = ({
    itemName,
    itemDescription,
    amountFormatted,
    isProcessing = false,
    onContinueToPayment,
    disabled = false,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const isReady = Boolean(itemName && amountFormatted);
    const isButtonDisabled = disabled || !isReady || isProcessing;

    return (
        <div className={styles.card}>
            <div className={styles.topBody}>
                <span className={styles.headerLabel}>Checkout Summary</span>

                <AnimatePresence mode="wait">
                    {isReady ? (
                        <motion.div
                            key={`${itemName}-${amountFormatted}`}
                            className={styles.itemRow}
                            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: SILK_EASE }}
                        >
                            <div className={styles.itemInfo}>
                                <span className={styles.itemName}>{itemName}</span>
                                {itemDescription && <span className={styles.itemDescription}>{itemDescription}</span>}
                            </div>
                            <span className={styles.amount}>{formatCurrencyDisplay(amountFormatted)}</span>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="empty"
                            className={styles.emptyStateText}
                            initial={shouldReduceMotion ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: SILK_EASE }}
                        >
                            Select a credit pack to continue.
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className={styles.footerBlock}>
                <div className={styles.securityBadge}>
                    <span className={styles.securityIcon} aria-hidden="true">
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                    </span>
                    <span>Encrypted checkout via Razorpay</span>
                </div>

                <motion.button
                    type="button"
                    className={styles.checkoutButton}
                    onClick={onContinueToPayment}
                    disabled={isButtonDisabled}
                    whileHover={shouldReduceMotion || isButtonDisabled ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion || isButtonDisabled ? undefined : { scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                >
                    {isProcessing ? (
                        <>
                            <span className={styles.spinner} aria-hidden="true" />
                            <span>Initializing Payment...</span>
                        </>
                    ) : (
                        <span>Continue to Payment</span>
                    )}
                </motion.button>
            </div>
        </div>
    );
};
