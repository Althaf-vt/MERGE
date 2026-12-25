import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../../shared/components/ui/modal/modal.component';
import styles from './cancel-subscription-modal.module.css';
import type { CancelSubscriptionModalProps } from '../../types/billing.types';

const CANCELLATION_REASONS = [
    'Found a meaningful connection on MERGE',
    'Taking a temporary break from dating',
    'Too expensive / looking for promotions',
    'Not receiving enough compatible matches',
    'Technical issues or prefer basic features',
    'Other reason',
];

export const CancelSubscriptionModal: React.FC<CancelSubscriptionModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    isSubmitting = false,
    currentPeriodEnd,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const [selectedReason, setSelectedReason] = useState(CANCELLATION_REASONS[0]);

    const formattedDate = currentPeriodEnd
        ? new Date(currentPeriodEnd).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
          })
        : 'the end of your current cycle';

    const handleConfirm = () => {
        onConfirm(selectedReason);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            maxWidth={500}
            disableClose={isSubmitting}
            ariaLabel="Cancel subscription"
            className={styles.modalShell}
        >
            <div className={styles.content}>
                <div className={styles.iconWrapper} aria-hidden="true">
                    <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                        <line x1="12" y1="9" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                </div>

                <h2 className={styles.title}>Cancel Subscription</h2>
                <p className={styles.subtitle}>
                    Auto-renewal will be turned off and your Premium benefits stay active until{' '}
                    <span className={styles.highlightDate}>{formattedDate}</span>.
                </p>

                <div className={styles.reasonsSection}>
                    <span className={styles.reasonsLabel}>Help us improve — why are you cancelling?</span>
                    <div className={styles.reasonsList} role="radiogroup" aria-label="Cancellation reason">
                        {CANCELLATION_REASONS.map((reason) => {
                            const isSelected = selectedReason === reason;
                            return (
                                <button
                                    key={reason}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    disabled={isSubmitting}
                                    className={`${styles.reasonItem} ${isSelected ? styles.reasonItemSelected : ''}`}
                                    onClick={() => setSelectedReason(reason)}
                                >
                                    {isSelected && !shouldReduceMotion && (
                                        <motion.span
                                            layoutId="cancel-reason-highlight"
                                            className={styles.reasonHighlight}
                                            transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className={styles.reasonRadio} aria-hidden="true">
                                        {isSelected && <span className={styles.reasonRadioDot} />}
                                    </span>
                                    <span className={styles.reasonText}>{reason}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className={styles.actionsRow}>
                    <motion.button
                        type="button"
                        className={styles.keepButton}
                        onClick={onClose}
                        disabled={isSubmitting}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                        Keep Subscription
                    </motion.button>

                    <motion.button
                        type="button"
                        className={styles.confirmButton}
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                        {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
                    </motion.button>
                </div>
            </div>
        </Modal>
    );
};
