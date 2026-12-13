import { useState } from 'react';
import type { FormEvent } from 'react';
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
                <h2 id="appeal-otp-heading" className={styles.title}>
                    {title}
                </h2>
                <p className={styles.subtitle}>{subtitle}</p>
            </div>

            {!otpRequested ? (
                <form className={styles.form} onSubmit={handleRequestOtp} noValidate>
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

                    {errorMessage && (
                        <div className={styles.errorAlert} role="alert">
                            {errorMessage}
                        </div>
                    )}

                    <button type="submit" className={styles.primaryBtn} disabled={isRequesting}>
                        {isRequesting ? 'Sending Code...' : 'Send Verification Code'}
                    </button>
                </form>
            ) : (
                <form className={styles.form} onSubmit={handleVerifyOtp} noValidate>
                    {infoMessage && <div className={styles.infoBanner}>{infoMessage}</div>}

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

                    {errorMessage && (
                        <div className={styles.errorAlert} role="alert">
                            {errorMessage}
                        </div>
                    )}

                    <button type="submit" className={styles.primaryBtn} disabled={isVerifying}>
                        {isVerifying ? 'Verifying...' : 'Verify Code'}
                    </button>
                </form>
            )}
        </section>
    );
};
