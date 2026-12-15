import React, { useState } from 'react';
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
    const baselineDraft = initialDraft ?? '';
    const [draft, setDraft] = useState<string>(baselineDraft);
    const isPending = status === LUMEN_RECOMMENDATION_STATUS.PENDING;
    const isLocallyEdited = draft.trim() !== baselineDraft.trim();

    if (!isPending) {
        const displayMessage =
            status === LUMEN_RECOMMENDATION_STATUS.APPROVED_AND_SENT
                ? finalSentMessage || baselineDraft || 'No message recorded.'
                : baselineDraft || 'No draft available.';

        return (
            <section className={styles.panel}>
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
            </section>
        );
    }

    const handleApprove = () => {
        const trimmed = draft.trim();
        onApprove(isLocallyEdited && trimmed.length > 0 ? trimmed : undefined);
    };

    return (
        <section className={styles.panel}>
            <div className={styles.headerRow}>
                <h2 className={styles.heading}>Review Icebreaker Draft</h2>
                {isLocallyEdited && <span className={styles.editedBadge}>Edited</span>}
            </div>

            <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={LUMEN_VALIDATION.MAX_EDITED_MESSAGE_LENGTH}
                rows={4}
                disabled={isSubmitting}
                placeholder="Write or refine your opening message..."
                className={styles.textarea}
            />

            <div className={styles.metaRow}>
                <span className={styles.charCount}>
                    {draft.length}/{LUMEN_VALIDATION.MAX_EDITED_MESSAGE_LENGTH}
                </span>
            </div>

            <div className={styles.actions}>
                <button type="button" onClick={onDiscard} disabled={isSubmitting} className={styles.discardButton}>
                    Discard
                </button>
                <button type="button" onClick={handleApprove} disabled={isSubmitting} className={styles.approveButton}>
                    {isSubmitting ? 'Sending...' : 'Approve & Send'}
                </button>
            </div>
        </section>
    );
};
