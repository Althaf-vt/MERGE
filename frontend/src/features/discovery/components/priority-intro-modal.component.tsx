import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { PRIORITY_INTRO_CONSTANTS } from '../constants/discovery.constants';
import type { PriorityIntroModalProps } from '../types/discovery.types';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import styles from './priority-intro-modal.module.css';

export const PriorityIntroModal: React.FC<PriorityIntroModalProps> = (props) => {
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;

    return (
        <Modal
            isOpen={props.isOpen && priorityCreditsEnabled}
            onClose={props.onClose}
            size="md"
            maxWidth={490}
            disableClose={props.isSubmitting}
            ariaLabelledBy="priority-intro-title"
            className={styles.priorityModalCard}
        >
            <PriorityIntroModalContent key={props.recipientName} {...props} />
        </Modal>
    );
};

const PriorityIntroModalContent: React.FC<PriorityIntroModalProps> = ({
    recipientName,
    recipientPhotoUrl,
    onClose,
    onConfirm,
    isSubmitting = false,
    availableCredits = 0,
    isCreditLoading = false,
    creditCost,
    canBuyCredits,
    onBuyCredits,
}) => {
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const effectiveCost = creditCost ?? publicSettings?.priorityIntroCreditCost ?? PRIORITY_INTRO_CONSTANTS.CREDIT_COST;
    const effectiveCanBuyCredits = (canBuyCredits ?? true) && priorityCreditsEnabled && allowCreditPurchases;

    const [message, setMessage] = useState('');
    const [imageError, setImageError] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    const hasSufficientCredits = availableCredits >= effectiveCost;
    const fallbackInitial = recipientName.trim().charAt(0).toUpperCase() || 'U';

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const text = e.target.value;
        if (text.length <= PRIORITY_INTRO_CONSTANTS.MAX_CHARACTERS) {
            setMessage(text);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!priorityCreditsEnabled || !hasSufficientCredits) return;
        onConfirm(message);
    };

    return (
        <>
            {/* Header */}
            <div className={styles.modalHeader}>
                <div className={styles.headerLeft}>
                    {recipientPhotoUrl && !imageError ? (
                        <img
                            src={recipientPhotoUrl}
                            alt={recipientName}
                            className={styles.avatar}
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <div className={styles.avatarFallback}>{fallbackInitial}</div>
                    )}
                    <div className={styles.headerText}>
                        <h3 id="priority-intro-title" className={styles.title}>
                            Priority Intro to {recipientName}
                        </h3>
                        <p className={styles.subtitle}>Send a direct priority notification to stand out.</p>
                    </div>
                </div>
            </div>

            {/* Body Form */}
            <form onSubmit={handleSubmit}>
                <div className={styles.modalBody}>
                    <div className={styles.textareaWrapper}>
                        <textarea
                            className={styles.textarea}
                            placeholder="Write a high-signal message to stand out..."
                            value={message}
                            onChange={handleTextChange}
                            maxLength={PRIORITY_INTRO_CONSTANTS.MAX_CHARACTERS}
                            disabled={isSubmitting}
                            autoFocus
                        />
                        <span className={styles.charCounter}>
                            {message.length} / {PRIORITY_INTRO_CONSTANTS.MAX_CHARACTERS}
                        </span>
                    </div>
                </div>

                {/* Footer */}
                <div className={styles.modalFooter}>
                    <div className={styles.creditGroup}>
                        <div
                            className={`${styles.creditBadge} ${!hasSufficientCredits && !isCreditLoading ? styles.creditBadgeWarning : ''}`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                            </svg>
                            <span>
                                {effectiveCost} {effectiveCost === 1 ? 'Credit' : 'Credits'}
                                {isCreditLoading ? '' : ` · Bal: ${availableCredits}`}
                            </span>
                        </div>

                        {!hasSufficientCredits && !isCreditLoading && effectiveCanBuyCredits && onBuyCredits && (
                            <button type="button" className={styles.buyCreditsCta} onClick={onBuyCredits}>
                                Buy Credits
                            </button>
                        )}
                    </div>

                    <div className={styles.footerActions}>
                        <motion.button
                            type="button"
                            className={styles.cancelButton}
                            onClick={onClose}
                            disabled={isSubmitting}
                            whileHover={isSubmitting || shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={isSubmitting || shouldReduceMotion ? undefined : { scale: 0.97 }}
                        >
                            Cancel
                        </motion.button>
                        <motion.button
                            type="submit"
                            className={styles.submitButton}
                            disabled={isSubmitting || !hasSufficientCredits || !message.trim()}
                            whileHover={
                                isSubmitting || !hasSufficientCredits || !message.trim() || shouldReduceMotion
                                    ? undefined
                                    : { y: -1, scale: 1.015 }
                            }
                            whileTap={
                                isSubmitting || !hasSufficientCredits || !message.trim() || shouldReduceMotion
                                    ? undefined
                                    : { scale: 0.97 }
                            }
                        >
                            {isSubmitting
                                ? 'Sending...'
                                : !hasSufficientCredits && !isCreditLoading
                                  ? 'Insufficient Credits'
                                  : 'Send Intro'}
                        </motion.button>
                    </div>
                </div>
            </form>
        </>
    );
};
