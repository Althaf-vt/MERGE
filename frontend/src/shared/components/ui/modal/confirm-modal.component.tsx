import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../motion';
import { Modal } from './modal.component';
import styles from './confirm-modal.module.css';

export type ConfirmModalTone = 'danger' | 'primary' | 'warning';

export interface ConfirmModalProps {
    isOpen: boolean;
    title: React.ReactNode;
    description: React.ReactNode;
    note?: React.ReactNode;
    icon?: React.ReactNode;
    tone?: ConfirmModalTone;
    cancelLabel?: string;
    confirmLabel?: string;
    loadingLabel?: string;
    isConfirming?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

/**
 * Shared confirmation dialog built on top of `Modal`.
 * Keeps icon-medallion hover feedback, staggered reveals, and text-only pill actions consistent.
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    title,
    description,
    note,
    icon,
    tone = 'danger',
    cancelLabel = 'Cancel',
    confirmLabel = 'Confirm',
    loadingLabel = 'Processing...',
    isConfirming = false,
    onConfirm,
    onClose,
}) => {
    const [isHoveringConfirm, setIsHoveringConfirm] = useState(false);
    const shouldReduceMotion = useReducedMotion();
    const titleId = useId();
    const descriptionId = useId();

    const iconToneClass =
        tone === 'primary' ? styles.iconPrimary : tone === 'warning' ? styles.iconWarning : styles.iconDanger;
    const iconActiveToneClass =
        tone === 'primary'
            ? styles.iconPrimaryActive
            : tone === 'warning'
              ? styles.iconWarningActive
              : styles.iconDangerActive;
    const confirmToneClass =
        tone === 'primary' ? styles.confirmPrimary : tone === 'warning' ? styles.confirmWarning : styles.confirmDanger;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="sm"
            disableClose={isConfirming}
            ariaLabelledBy={titleId}
            ariaDescribedBy={descriptionId}
            className={styles.confirmCard}
        >
            {icon && (
                <motion.div
                    className={`${styles.iconCircle} ${iconToneClass} ${isHoveringConfirm ? iconActiveToneClass : ''}`}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
                    animate={{
                        opacity: 1,
                        scale: isHoveringConfirm && !shouldReduceMotion ? 1.08 : 1,
                    }}
                    transition={
                        shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 380, damping: 24, delay: 0.04 }
                    }
                >
                    {icon}
                </motion.div>
            )}

            <motion.div
                className={styles.content}
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.06, ease: SILK_EASE }}
            >
                <h3 id={titleId} className={styles.title}>
                    {title}
                </h3>
                <p id={descriptionId} className={styles.description}>
                    {description}
                </p>
                {note && <p className={styles.note}>{note}</p>}
            </motion.div>

            <motion.div
                className={styles.actions}
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: 0.1, ease: SILK_EASE }}
            >
                <motion.button
                    type="button"
                    className={styles.cancelButton}
                    onClick={onClose}
                    disabled={isConfirming}
                    whileHover={isConfirming || shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={isConfirming || shouldReduceMotion ? undefined : { scale: 0.97 }}
                >
                    {cancelLabel}
                </motion.button>
                <motion.button
                    type="button"
                    className={`${styles.confirmButton} ${confirmToneClass}`}
                    onClick={onConfirm}
                    disabled={isConfirming}
                    onMouseEnter={() => setIsHoveringConfirm(true)}
                    onMouseLeave={() => setIsHoveringConfirm(false)}
                    onFocus={() => setIsHoveringConfirm(true)}
                    onBlur={() => setIsHoveringConfirm(false)}
                    whileHover={isConfirming || shouldReduceMotion ? undefined : { y: -1, scale: 1.015 }}
                    whileTap={isConfirming || shouldReduceMotion ? undefined : { scale: 0.97 }}
                >
                    {isConfirming ? loadingLabel : confirmLabel}
                </motion.button>
            </motion.div>
        </Modal>
    );
};
