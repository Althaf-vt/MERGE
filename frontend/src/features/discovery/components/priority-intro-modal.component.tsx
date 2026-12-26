import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { SILK_EASE } from '../../../shared/components/motion';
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
        <div className={styles.modalShell}>
            {/* Header */}
            <motion.div
                className={styles.modalHeader}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: SILK_EASE }}
            >
                <div className={styles.avatarWrap}>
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
                    <span className={styles.avatarBolt} aria-hidden="true">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                    </span>
                </div>
                <div className={styles.headerText}>
                    <h3 id="priority-intro-title" className={styles.title}>
                        Priority Intro to {recipientName}
                    </h3>
                    <p className={styles.subtitle}>Delivered straight to their inbox so you stand out.</p>
                </div>
            </motion.div>

            {/* Body Form */}
            <form className={styles.form} onSubmit={handleSubmit}>
                <motion.div
                    className={styles.textareaWrapper}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: shouldReduceMotion ? 0 : 0.26,
                        delay: shouldReduceMotion ? 0 : 0.04,
                        ease: SILK_EASE,
                    }}
                >
                    <textarea
                        className={styles.textarea}
                        placeholder={`Write a personal note to ${recipientName}...`}
                        value={message}
                        onChange={handleTextChange}
                        maxLength={PRIORITY_INTRO_CONSTANTS.MAX_CHARACTERS}
                        disabled={isSubmitting}
                        autoFocus
                    />
                    <span
                        className={`${styles.charCounter} ${
                            message.length >= PRIORITY_INTRO_CONSTANTS.MAX_CHARACTERS - 20 ? styles.charCounterWarn : ''
                        }`}
                    >
                        {message.length} / {PRIORITY_INTRO_CONSTANTS.MAX_CHARACTERS}
                    </span>
                </motion.div>

                {/* Footer */}
                <motion.div
                    className={styles.modalFooter}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: shouldReduceMotion ? 0 : 0.26,
                        delay: shouldReduceMotion ? 0 : 0.08,
                        ease: SILK_EASE,
                    }}
                >
                    <div className={styles.creditGroup}>
                        <div
                            className={`${styles.creditBadge} ${!hasSufficientCredits && !isCreditLoading ? styles.creditBadgeWarning : ''}`}
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                            </svg>
                            <span>
                                {effectiveCost} {effectiveCost === 1 ? 'Credit' : 'Credits'}
                                {isCreditLoading ? '' : ` · ${availableCredits} left`}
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
                </motion.div>
            </form>
        </div>
    );
};
