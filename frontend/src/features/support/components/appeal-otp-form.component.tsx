import { useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { useRequestAppealOtpMutation, useVerifyAppealOtpMutation } from '../api/support.api';
import { SUPPORT_POLICY } from '../constants/support.constants';
import styles from './appeal-otp-form.module.css';

export interface AppealOtpFormProps {
    ticketCode?: string;
    title?: string;
    subtitle?: string;
    onVerified: (result: { email: string; appealToken: string }) => void;
}

const extractApiErrorMessage = (error: unknown, fallback: string): string => {
    if (error && typeof error === 'object' && 'data' in error) {
        const data = (error as { data?: { error?: { message?: string }; message?: string } }).data;
        if (data?.error?.message) {
            return data.error.message;
        }
        if (data?.message) {
            return data.message;
        }
    }
    return fallback;
};

export const AppealOtpForm = ({
    ticketCode,
    title = 'Verify Your Email',
    subtitle = 'Enter your email address to receive a 6-digit verification code.',
    onVerified,
}: AppealOtpFormProps) => {
    const reduced = useReducedMotion();
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [otpRequested, setOtpRequested] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);

    const [requestOtp, { isLoading: isRequesting }] = useRequestAppealOtpMutation();
    const [verifyOtp, { isLoading: isVerifying }] = useVerifyAppealOtpMutation();

    const handleRequestOtp = async (event?: FormEvent<HTMLFormElement>) => {
        event?.preventDefault();
        setErrorMessage(null);
        setInfoMessage(null);

        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) {
            setErrorMessage('Please enter your email address.');
            return;
        }

        try {
            await requestOtp({ email: normalizedEmail }).unwrap();
            setEmail(normalizedEmail);
            setOtpRequested(true);
            setInfoMessage(
                `A ${SUPPORT_POLICY.APPEAL_OTP_LENGTH}-digit verification code has been sent to ${normalizedEmail}.`,
            );
        } catch (err: unknown) {
            setErrorMessage(extractApiErrorMessage(err, 'Unable to send verification code. Please try again.'));
        }
    };

    const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const trimmedOtp = otp.trim();
        if (trimmedOtp.length !== SUPPORT_POLICY.APPEAL_OTP_LENGTH) {
            setErrorMessage(`Please enter the ${SUPPORT_POLICY.APPEAL_OTP_LENGTH}-digit code.`);
            return;
        }

        try {
            const response = await verifyOtp({
                email: email.trim().toLowerCase(),
                otp: trimmedOtp,
                ticketCode: ticketCode || undefined,
            }).unwrap();

            const appealToken = response.data?.appealToken;
            if (!response.data?.verified || !appealToken) {
                setErrorMessage('Verification could not be completed. Please try again.');
                return;
            }

            onVerified({ email: email.trim().toLowerCase(), appealToken });
        } catch (err: unknown) {
            setErrorMessage(extractApiErrorMessage(err, 'Invalid or expired verification code.'));
        }
    };

    return (
        <section className={styles.otpCard} aria-labelledby="appeal-otp-heading">
            <div className={styles.header}>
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
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                    </svg>
                </div>
                <div>
                    <h2 id="appeal-otp-heading" className={styles.title}>
                        {title}
                    </h2>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {!otpRequested ? (
                    <motion.form
                        key="appeal-otp-step-email"
                        className={styles.form}
                        onSubmit={handleRequestOtp}
                        noValidate
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: reduced ? 0 : 0.22, ease: SILK_EASE }}
                    >
                        <div className={styles.fieldGroup}>
                            <label htmlFor="appeal-otp-email" className={styles.label}>
                                Email Address
                            </label>
                            <input
                                id="appeal-otp-email"
                                type="email"
                                className={styles.input}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                disabled={isRequesting}
                                required
                            />
                        </div>

                        <AnimatePresence>
                            {errorMessage && (
                                <motion.div
                                    key="otp-email-error"
                                    className={styles.errorAlert}
                                    role="alert"
                                    initial={reduced ? false : { opacity: 0, y: -4, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                    transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                >
                                    {errorMessage}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <motion.button
                            type="submit"
                            className={styles.primaryBtn}
                            disabled={isRequesting}
                            whileHover={isRequesting || reduced ? undefined : { y: -1, scale: 1.008 }}
                            whileTap={isRequesting || reduced ? undefined : { scale: 0.98 }}
                        >
                            {isRequesting ? 'Sending Code...' : 'Send Verification Code'}
                        </motion.button>
                    </motion.form>
                ) : (
                    <motion.form
                        key="appeal-otp-step-code"
                        className={styles.form}
                        onSubmit={handleVerifyOtp}
                        noValidate
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: reduced ? 0 : 0.22, ease: SILK_EASE }}
                    >
                        <AnimatePresence>
                            {infoMessage && (
                                <motion.div
                                    key="otp-info"
                                    className={styles.infoBanner}
                                    initial={reduced ? false : { opacity: 0, y: -4, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                    transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                >
                                    {infoMessage}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="appeal-otp-code" className={styles.label}>
                                Verification Code
                            </label>
                            <input
                                id="appeal-otp-code"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                className={styles.input}
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, '').slice(0, SUPPORT_POLICY.APPEAL_OTP_LENGTH))
                                }
                                maxLength={SUPPORT_POLICY.APPEAL_OTP_LENGTH}
                                placeholder="Enter 6-digit code"
                                disabled={isVerifying}
                                required
                            />
                        </div>

                        <div className={styles.actionsRow}>
                            <button
                                type="button"
                                className={styles.linkBtn}
                                onClick={() => {
                                    setOtpRequested(false);
                                    setOtp('');
                                    setErrorMessage(null);
                                    setInfoMessage(null);
                                }}
                                disabled={isRequesting || isVerifying}
                            >
                                Change Email
                            </button>
                            <button
                                type="button"
                                className={styles.linkBtn}
                                onClick={() => void handleRequestOtp()}
                                disabled={isRequesting || isVerifying}
                            >
                                {isRequesting ? 'Resending...' : 'Resend Code'}
                            </button>
                        </div>

                        <AnimatePresence>
                            {errorMessage && (
                                <motion.div
                                    key="otp-code-error"
                                    className={styles.errorAlert}
                                    role="alert"
                                    initial={reduced ? false : { opacity: 0, y: -4, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                    transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                >
                                    {errorMessage}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <motion.button
                            type="submit"
                            className={styles.primaryBtn}
                            disabled={isVerifying}
                            whileHover={isVerifying || reduced ? undefined : { y: -1, scale: 1.008 }}
                            whileTap={isVerifying || reduced ? undefined : { scale: 0.98 }}
                        >
                            {isVerifying ? 'Verifying...' : 'Verify Code'}
                        </motion.button>
                    </motion.form>
                )}
            </AnimatePresence>
        </section>
    );
};
