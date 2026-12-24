import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { PRIORITY_INTRO_CONSTANTS } from '../constants/discovery.constants';
import type { PriorityIntroModalProps } from '../types/discovery.types';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import styles from './priority-intro-modal.module.css';

export const PriorityIntroModal: React.FC<PriorityIntroModalProps> = (props) => {
    const { publicSettings } = usePublicSettings();
    const reduced = useReducedMotion();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;

    return (
        <AnimatePresence>
            {props.isOpen && priorityCreditsEnabled && (
                <PriorityIntroModalContent key={props.recipientName} reduced={!!reduced} {...props} />
            )}
        </AnimatePresence>
    );
};

const PriorityIntroModalContent: React.FC<PriorityIntroModalProps & { reduced: boolean }> = ({
    isOpen,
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
    reduced,
}) => {
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const effectiveCost = creditCost ?? publicSettings?.priorityIntroCreditCost ?? PRIORITY_INTRO_CONSTANTS.CREDIT_COST;
    const effectiveCanBuyCredits = (canBuyCredits ?? true) && priorityCreditsEnabled && allowCreditPurchases;

    const [message, setMessage] = useState('');
    const [imageError, setImageError] = useState(false);

    const hasSufficientCredits = availableCredits >= effectiveCost;

    // Handle Escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen && !isSubmitting) {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isSubmitting, onClose]);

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
        <motion.div
            className={styles.modalOverlay}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="priority-intro-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: SILK_EASE }}
        >
            <motion.div
                className={styles.modalContent}
                onClick={(e) => e.stopPropagation()}
                initial={reduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: reduced ? 0 : 0.26, ease: EXPO_EASE }}
            >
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
                            <p className={styles.subtitle}>
                                Bypass the algorithm. Send a direct notification directly to their device.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Close dialog"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <div
                                className={`${styles.creditBadge} ${!hasSufficientCredits && !isCreditLoading ? styles.creditBadgeWarning : ''}`}
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                                </svg>
                                <span>
                                    Cost: {effectiveCost} {effectiveCost === 1 ? 'Credit' : 'Credits'}
                                    {isCreditLoading ? '' : ` (Bal: ${availableCredits})`}
                                </span>
                            </div>

                            {!hasSufficientCredits && !isCreditLoading && effectiveCanBuyCredits && onBuyCredits && (
                                <button type="button" className={styles.buyCreditsCta} onClick={onBuyCredits}>
                                    Buy Credits
                                </button>
                            )}
                        </div>

                        <div className={styles.footerActions}>
                            <button
                                type="button"
                                className={styles.cancelButton}
                                onClick={onClose}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className={styles.submitButton}
                                disabled={isSubmitting || !hasSufficientCredits || !message.trim()}
                            >
                                {isSubmitting
                                    ? 'Sending...'
                                    : !hasSufficientCredits && !isCreditLoading
                                      ? 'Insufficient Credits'
                                      : 'Send Introduction'}
                            </button>
                        </div>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};
