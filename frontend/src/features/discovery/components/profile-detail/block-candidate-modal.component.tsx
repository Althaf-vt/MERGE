import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal } from '../../../../shared/components/ui/modal/modal.component';
import { BLOCK_CANDIDATE_REASONS } from '../../constants/discovery.constants';
import type { BlockCandidateModalProps, BlockCandidateReason } from '../../types/discovery.types';
import styles from './block-candidate-modal.module.css';

export const BlockCandidateModal: React.FC<BlockCandidateModalProps> = ({
    isOpen,
    candidateName,
    isSubmitting = false,
    onClose,
    onConfirm,
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="sm"
            maxWidth={440}
            disableClose={isSubmitting}
            ariaLabelledBy="block-candidate-title"
        >
            <BlockCandidateModalContent
                key={candidateName}
                candidateName={candidateName}
                isSubmitting={isSubmitting}
                onClose={onClose}
                onConfirm={onConfirm}
            />
        </Modal>
    );
};

interface BlockCandidateModalContentProps {
    candidateName: string;
    isSubmitting: boolean;
    onClose: () => void;
    onConfirm: (reason: BlockCandidateReason) => void;
}

const BlockCandidateModalContent: React.FC<BlockCandidateModalContentProps> = ({
    candidateName,
    isSubmitting,
    onClose,
    onConfirm,
}) => {
    const [selectedReason, setSelectedReason] = useState<BlockCandidateReason>('PERSONAL_PREFERENCE');
    const shouldReduceMotion = useReducedMotion();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm(selectedReason);
    };

    return (
        <div className={styles.contentWrap}>
            <header className={styles.header}>
                <div className={styles.headerIcon} aria-hidden="true">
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
                        <circle cx="12" cy="12" r="10" />
                        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                    </svg>
                </div>
                <div>
                    <h2 id="block-candidate-title" className={styles.title}>
                        Block {candidateName}?
                    </h2>
                    <p className={styles.description}>
                        They will be removed from your Discovery feed and won&apos;t be able to view your profile or
                        interact with you. You can unblock them later from Account &rarr; Blocked Users.
                    </p>
                </div>
            </header>

            <form onSubmit={handleSubmit} className={styles.form}>
                <fieldset className={styles.fieldset}>
                    <legend className={styles.legend}>Select a reason</legend>
                    <div className={styles.optionsList}>
                        {BLOCK_CANDIDATE_REASONS.map((option) => {
                            const isSelected = selectedReason === option.value;
                            return (
                                <label
                                    key={option.value}
                                    className={`${styles.optionRow} ${isSelected ? styles.optionRowActive : ''}`}
                                >
                                    {isSelected && (
                                        <motion.span
                                            layoutId="block-reason-active-highlight"
                                            className={styles.activeHighlight}
                                            transition={
                                                shouldReduceMotion
                                                    ? { duration: 0 }
                                                    : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                            }
                                            aria-hidden="true"
                                        />
                                    )}
                                    <input
                                        type="radio"
                                        name="blockReason"
                                        value={option.value}
                                        checked={isSelected}
                                        onChange={() => setSelectedReason(option.value)}
                                        disabled={isSubmitting}
                                        className={styles.optionRadio}
                                    />
                                    <span className={styles.optionLabel}>{option.label}</span>
                                </label>
                            );
                        })}
                    </div>
                </fieldset>

                <div className={styles.footer}>
                    <motion.button
                        type="button"
                        className={styles.cancelBtn}
                        onClick={onClose}
                        disabled={isSubmitting}
                        whileHover={isSubmitting || shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={isSubmitting || shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                        Cancel
                    </motion.button>
                    <motion.button
                        type="submit"
                        className={styles.confirmBtn}
                        disabled={isSubmitting}
                        whileHover={isSubmitting || shouldReduceMotion ? undefined : { y: -1, scale: 1.015 }}
                        whileTap={isSubmitting || shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                        {isSubmitting ? 'Blocking...' : 'Block User'}
                    </motion.button>
                </div>
            </form>
        </div>
    );
};
