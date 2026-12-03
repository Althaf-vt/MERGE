import React, { useEffect, useState } from 'react';
import { BLOCK_CANDIDATE_REASONS } from '../../constants/discovery.constants';
import type {
    BlockCandidateModalProps,
    BlockCandidateReason,
} from '../../types/discovery.types';
import styles from './block-candidate-modal.module.css';

export const BlockCandidateModal: React.FC<BlockCandidateModalProps> = ({
    isOpen,
    candidateName,
    isSubmitting = false,
    onClose,
    onConfirm,
}) => {
    const [selectedReason, setSelectedReason] = useState<BlockCandidateReason>('PERSONAL_PREFERENCE');

    useEffect(() => {
        if (isOpen) {
            setSelectedReason('PERSONAL_PREFERENCE');
        }
    }, [isOpen]);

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

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm(selectedReason);
    };

    return (
        <div
            className={styles.overlay}
            onClick={() => {
                if (!isSubmitting) onClose();
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="block-candidate-title"
        >
            <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
                <header className={styles.header}>
                    <h2 id="block-candidate-title" className={styles.title}>
                        Block {candidateName}?
                    </h2>
                    <button
                        type="button"
                        className={styles.closeBtn}
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Close modal"
                    >
                        &times;
                    </button>
                </header>

                <p className={styles.description}>
                    They will be removed from your Discovery feed and won&apos;t be able to view your profile or interact with you. You can unblock them later from Account &rarr; Blocked Users.
                </p>

                <form onSubmit={handleSubmit} className={styles.form}>
                    <fieldset className={styles.fieldset}>
                        <legend className={styles.legend}>Select a reason</legend>
                        <div className={styles.optionsList}>
                            {BLOCK_CANDIDATE_REASONS.map((option) => (
                                <label
                                    key={option.value}
                                    className={`${styles.optionRow} ${
                                        selectedReason === option.value ? styles.optionRowActive : ''
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="blockReason"
                                        value={option.value}
                                        checked={selectedReason === option.value}
                                        onChange={() => setSelectedReason(option.value)}
                                        disabled={isSubmitting}
                                    />
                                    <span>{option.label}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <div className={styles.footer}>
                        <button
                            type="button"
                            className={styles.cancelBtn}
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={styles.confirmBtn}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Blocking...' : 'Block User'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
