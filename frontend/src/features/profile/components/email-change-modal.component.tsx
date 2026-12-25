import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import {
    useConfirmEmailChangeMutation,
    useInitiateEmailChangeMutation,
    useRequestSecurityOtpMutation,
} from '../api/profile.api';
import type { EmailChangeModalProps } from '../types/profile.types';
import styles from './security-modals.module.css';

export const EmailChangeModal: React.FC<EmailChangeModalProps> = (props) => {
    return (
        <Modal
            isOpen={props.isOpen}
            onClose={props.onClose}
            size="sm"
            showCloseButton={true}
            ariaLabel="Update Email Address"
        >
            {props.isOpen && <EmailChangeModalContent {...props} />}
        </Modal>
    );
};

const EmailChangeModalContent: React.FC<EmailChangeModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const shouldReduceMotion = useReducedMotion();
    const [requestOtp] = useRequestSecurityOtpMutation();
    const [initiateChange, { isLoading: isInitiating }] = useInitiateEmailChangeMutation();
    const [confirmChange, { isLoading: isConfirming }] = useConfirmEmailChangeMutation();

    const [step, setStep] = useState<1 | 2>(1);
    const [currentOtp, setCurrentOtp] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [newEmailOtp, setNewEmailOtp] = useState('');
    const [error, setError] = useState('');
    const [timeLeft, setTimeLeft] = useState(60);

    useEffect(() => {
        let isCancelled = false;

        const sendInitialOtp = async () => {
            try {
                await requestOtp().unwrap();
                if (!isCancelled) {
                    setTimeLeft(60);
                    setError('');
                }
            } catch (err: unknown) {
                if (!isCancelled) {
                    setError(getErrorMessage(err, 'Failed to request verification code.'));
                }
            }
        };

        void sendInitialOtp();

        return () => {
            isCancelled = true;
        };
    }, [requestOtp]);

    useEffect(() => {
        if (!isOpen || timeLeft <= 0) return;
        const timerId = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
        return () => clearInterval(timerId);
    }, [isOpen, timeLeft]);

    const handleRequestOtp = async () => {
        try {
            await requestOtp().unwrap();
            setTimeLeft(60);
            setError('');
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to request verification code.'));
        }
    };

    const handleInitiate = async () => {
        setError('');
        try {
            await initiateChange({ currentOtp, newEmail }).unwrap();
            setStep(2);
            setTimeLeft(60);
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to verify current email.'));
        }
    };

    const handleConfirm = async () => {
        setError('');
        try {
            await confirmChange({ newEmailOtp }).unwrap();
            onSuccess();
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to verify new email address.'));
        }
    };

    return (
        <div className={styles.modalInner}>
            <div className={styles.modalHeader}>
                <div className={styles.iconWrapper} aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                    </svg>
                </div>
                <h3 className={styles.title}>Update Email Address</h3>
            </div>

            {error && <div className={styles.errorBanner}>{error}</div>}

            <AnimatePresence mode="wait">
                {step === 1 ? (
                    <motion.div
                        key="email-step-1"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: SILK_EASE }}
                    >
                        <p className={styles.description}>
                            Verify ownership of your account using the code sent to your current email.
                        </p>
                        <div className={styles.inputGroup}>
                            <label htmlFor="currentEmailOtp">Current Email Verification Code</label>
                            <input
                                id="currentEmailOtp"
                                className={`${styles.input} ${styles.otpInput}`}
                                value={currentOtp}
                                onChange={(e) => setCurrentOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="------"
                            />
                        </div>
                        <div className={styles.timerRow}>
                            <span className={styles.timerLabel}>
                                {timeLeft > 0 ? `Resend code in ${timeLeft}s` : 'Did not receive code?'}
                            </span>
                            <button
                                type="button"
                                className={styles.resendBtn}
                                disabled={timeLeft > 0}
                                onClick={handleRequestOtp}
                            >
                                Resend Code
                            </button>
                        </div>
                        <div className={styles.inputGroup}>
                            <label htmlFor="newEmailInput">New Email Address</label>
                            <input
                                id="newEmailInput"
                                type="email"
                                className={styles.input}
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                placeholder="john@example.com"
                            />
                        </div>
                        <div className={styles.actionRow}>
                            <button
                                type="button"
                                className={styles.btnSecondary}
                                onClick={onClose}
                                disabled={isInitiating}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={styles.btnPrimary}
                                onClick={handleInitiate}
                                disabled={isInitiating}
                            >
                                {isInitiating ? 'Verifying...' : 'Next'}
                            </button>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="email-step-2"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: SILK_EASE }}
                    >
                        <p className={styles.description}>
                            We&apos;ve sent a verification code to <strong>{newEmail}</strong>. Enter it below to
                            confirm.
                        </p>
                        <div className={styles.inputGroup}>
                            <label htmlFor="newEmailOtp">New Email Verification Code</label>
                            <input
                                id="newEmailOtp"
                                className={`${styles.input} ${styles.otpInput}`}
                                value={newEmailOtp}
                                onChange={(e) => setNewEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="------"
                            />
                        </div>
                        <div className={styles.actionRow}>
                            <button
                                type="button"
                                className={styles.btnSecondary}
                                onClick={onClose}
                                disabled={isConfirming}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={styles.btnPrimary}
                                onClick={handleConfirm}
                                disabled={isConfirming}
                            >
                                {isConfirming ? 'Confirming...' : 'Update Email'}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
