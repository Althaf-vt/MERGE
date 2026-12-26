import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { PRIORITY_INTRO_LIMITS } from '../constants/connections.constants';
import type { PriorityIntroModalProps } from '../types/connections.types';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import styles from './priority-intro-modal.module.css';

export const PriorityIntroModal: React.FC<PriorityIntroModalProps> = (props) => {
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;

    return (
        <PriorityIntroModalContent
            key={props.recipientName}
            {...props}
            isOpen={Boolean(props.isOpen && priorityCreditsEnabled)}
        />
    );
};

const PriorityIntroModalContent: React.FC<PriorityIntroModalProps> = ({
    isOpen,
    recipientName,
    recipientPhotoUrl,
    isSubmitting = false,
    onClose,
    onConfirm,
    availableCredits = 0,
    isCreditLoading = false,
    creditCost,
    canBuyCredits,
    onBuyCredits,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const effectiveCost = creditCost ?? publicSettings?.priorityIntroCreditCost ?? PRIORITY_INTRO_LIMITS.CREDIT_COST;
    const effectiveCanBuyCredits = (canBuyCredits ?? true) && priorityCreditsEnabled && allowCreditPurchases;

    const [message, setMessage] = useState('');
    const [imageError, setImageError] = useState(false);

    const hasSufficientCredits = availableCredits >= effectiveCost;
    const fallbackInitial = recipientName.trim().charAt(0).toUpperCase() || '?';

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const text = e.target.value;
        if (text.length <= PRIORITY_INTRO_LIMITS.MAX_LENGTH) {
            setMessage(text);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!priorityCreditsEnabled || !hasSufficientCredits || !message.trim()) return;
        onConfirm(message.trim());
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            maxWidth={540}
            disableClose={isSubmitting}
            ariaLabelledBy="priority-intro-title"
            className={styles.modalShell}
        >
            <div className={styles.content}>
                <div className={styles.modalHeader}>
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
                        <p className={styles.subtitle}>
                            Stand out with a direct icebreaker message delivered to their inbox.
                        </p>
                    </div>
                </div>

                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.textareaWrapper}>
                        <textarea
                            className={styles.textarea}
                            placeholder={`Write a personal icebreaker to ${recipientName}...`}
                            value={message}
                            onChange={handleTextChange}
                            maxLength={PRIORITY_INTRO_LIMITS.MAX_LENGTH}
                            disabled={isSubmitting}
                            rows={4}
                            autoFocus
                        />
                        <span className={styles.charCounter}>
                            {message.length} / {PRIORITY_INTRO_LIMITS.MAX_LENGTH}
                        </span>
                    </div>

                    <div className={styles.modalFooter}>
                        <div className={styles.creditRow}>
                            <div
                                className={`${styles.creditBadge} ${
                                    !hasSufficientCredits && !isCreditLoading ? styles.creditBadgeWarning : ''
                                }`}
                            >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                                </svg>
                                <span>
                                    Cost: {effectiveCost} {effectiveCost === 1 ? 'Credit' : 'Credits'}
                                    {isCreditLoading ? '' : ` • Balance: ${availableCredits}`}
                                </span>
                            </div>

                            {!hasSufficientCredits && !isCreditLoading && effectiveCanBuyCredits && onBuyCredits && (
                                <motion.button
                                    type="button"
                                    className={styles.buyCreditsCta}
                                    onClick={onBuyCredits}
                                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                >
                                    Buy Credits
                                </motion.button>
                            )}
                        </div>

                        <div className={styles.footerActions}>
                            <motion.button
                                type="button"
                                className={styles.cancelButton}
                                onClick={onClose}
                                disabled={isSubmitting}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Cancel
                            </motion.button>
                            <motion.button
                                type="submit"
                                className={styles.submitButton}
                                disabled={isSubmitting || !hasSufficientCredits || !message.trim()}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                {isSubmitting ? (
                                    <>
                                        <span className={styles.spinner} aria-hidden="true" />
                                        <span>Sending...</span>
                                    </>
                                ) : !hasSufficientCredits && !isCreditLoading ? (
                                    'Insufficient Credits'
                                ) : (
                                    'Send Priority Intro'
                                )}
                            </motion.button>
                        </div>
                    </div>
                </form>
            </div>
        </Modal>
    );
};
