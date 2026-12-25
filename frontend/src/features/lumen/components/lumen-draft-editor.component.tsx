import React, { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { LUMEN_RECOMMENDATION_STATUS, LUMEN_VALIDATION } from '../constants/lumen.constants';
import type { LumenRecommendationStatus } from '../types/lumen.types';
import styles from './lumen-draft-editor.module.css';

interface LumenDraftEditorProps {
    initialDraft: string | null;
    finalSentMessage: string | null;
    draftEdited: boolean;
    status: LumenRecommendationStatus;
    isSubmitting: boolean;
    onApprove: (editedMessage?: string) => void;
    onDiscard: () => void;
}

export const LumenDraftEditor: React.FC<LumenDraftEditorProps> = ({
    initialDraft,
    finalSentMessage,
    draftEdited,
    status,
    isSubmitting,
    onApprove,
    onDiscard,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const baselineDraft = initialDraft ?? '';
    const [draft, setDraft] = useState<string>(baselineDraft);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const isPending = status === LUMEN_RECOMMENDATION_STATUS.PENDING;
    const isLocallyEdited = draft.trim() !== baselineDraft.trim();

    useLayoutEffect(() => {
        const el = textareaRef.current;
        if (!el) return;

        const syncHeight = () => {
            el.style.height = '0px';
            el.style.height = `${el.scrollHeight}px`;
        };

        syncHeight();

        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(syncHeight);
        observer.observe(el);
        return () => observer.disconnect();
    }, [draft]);

    if (!isPending) {
        const displayMessage =
            status === LUMEN_RECOMMENDATION_STATUS.APPROVED_AND_SENT
                ? finalSentMessage || baselineDraft || 'No message recorded.'
                : baselineDraft || 'No draft available.';

        return (
            <motion.section
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.01 : 0.38, delay: 0.08, ease: EXPO_EASE }}
                className={styles.panel}
            >
                <div className={styles.headerRow}>
                    <h2 className={styles.heading}>Icebreaker Message</h2>
                    {status === LUMEN_RECOMMENDATION_STATUS.APPROVED_AND_SENT && draftEdited && (
                        <span className={styles.editedBadge}>Draft Edited</span>
                    )}
                </div>
                <p className={styles.readOnlyMessage}>{displayMessage}</p>
                {status === LUMEN_RECOMMENDATION_STATUS.EXPIRED && (
                    <p className={styles.statusNote}>This recommendation expired before a response was sent.</p>
                )}
                {status === LUMEN_RECOMMENDATION_STATUS.DISCARDED && (
                    <p className={styles.statusNote}>You discarded this recommendation.</p>
                )}
            </motion.section>
        );
    }

    const handleApprove = () => {
        const trimmed = draft.trim();
        onApprove(isLocallyEdited && trimmed.length > 0 ? trimmed : undefined);
    };

    return (
        <motion.section
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.38, delay: 0.08, ease: EXPO_EASE }}
            className={styles.panel}
        >
            <div className={styles.headerRow}>
                <h2 className={styles.heading}>Review Icebreaker Draft</h2>
                <div className={styles.headerBadges}>
                    {isLocallyEdited && <span className={styles.editedBadge}>Edited</span>}
                    <span className={styles.charCount}>
                        {draft.length}/{LUMEN_VALIDATION.MAX_EDITED_MESSAGE_LENGTH}
                    </span>
                </div>
            </div>

            <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={LUMEN_VALIDATION.MAX_EDITED_MESSAGE_LENGTH}
                rows={1}
                disabled={isSubmitting}
                placeholder="Write or refine your opening message..."
                className={styles.textarea}
            />

            <div className={styles.actions}>
                <AnimatePresence>
                    {isLocallyEdited && (
                        <motion.button
                            key="reset-draft"
                            type="button"
                            onClick={() => setDraft(baselineDraft)}
                            disabled={isSubmitting}
                            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                            whileHover={shouldReduceMotion || isSubmitting ? undefined : { scale: 1.02 }}
                            whileTap={shouldReduceMotion || isSubmitting ? undefined : { scale: 0.97 }}
                            transition={{ duration: shouldReduceMotion ? 0.01 : 0.18, ease: SILK_EASE }}
                            className={styles.resetButton}
                        >
                            Reset
                        </motion.button>
                    )}
                </AnimatePresence>
                <motion.button
                    type="button"
                    onClick={onDiscard}
                    disabled={isSubmitting}
                    whileHover={shouldReduceMotion || isSubmitting ? undefined : { scale: 1.02 }}
                    whileTap={shouldReduceMotion || isSubmitting ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={styles.discardButton}
                >
                    Discard
                </motion.button>
                <motion.button
                    type="button"
                    onClick={handleApprove}
                    disabled={isSubmitting}
                    whileHover={shouldReduceMotion || isSubmitting ? undefined : { scale: 1.02 }}
                    whileTap={shouldReduceMotion || isSubmitting ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={styles.approveButton}
                >
                    <span>{isSubmitting ? 'Sending...' : 'Approve & Send'}</span>
                    {!isSubmitting && (
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="m22 2-7 20-4-9-9-4Z" />
                            <path d="M22 2 11 13" />
                        </svg>
                    )}
                </motion.button>
            </div>
        </motion.section>
    );
};
