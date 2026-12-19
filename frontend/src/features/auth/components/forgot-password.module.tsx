import React, { useId, useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForgotPasswordMutation, useResetPasswordMutation } from '../api/auth.api';
import styles from './login-form.module.css';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { EyeIcon, EyeOffIcon } from './password-toggle-icons.component';

export const ForgotPassword = () => {
    const navigate = useNavigate();
    const fieldsId = useId();
    const [step, setStep] = useState<1 | 2>(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Resend countdown state
    const [countdown, setCountdown] = useState(60);

    // UI Toggle State
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [forgotPassword, { isLoading: isSending }] = useForgotPasswordMutation();
    const [resetPassword, { isLoading: isResetting }] = useResetPasswordMutation();

    // Timer countdown logic for Step 2
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        if (step === 2 && countdown > 0) {
            timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
        }
        return () => clearTimeout(timer);
    }, [step, countdown]);

    // Realtime password criteria verification
    const passwordChecks = {
        length: newPassword.length >= 8 && newPassword.length <= 128,
        hasUpper: /[A-Z]/.test(newPassword),
        hasLower: /[a-z]/.test(newPassword),
        hasNumber: /[0-9]/.test(newPassword),
        hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(newPassword),
        noSpaces: newPassword.length > 0 && !/\s/.test(newPassword),
    };

    const passedCount = Object.values(passwordChecks).filter(Boolean).length;

    // Strength tier calculations
    const getStrengthTier = () => {
        if (passedCount <= 2) return { text: 'Weak', className: styles.meterWeak, activeBars: 1 };
        if (passedCount <= 4) return { text: 'Fair', className: styles.meterFair, activeBars: 2 };
        if (passedCount === 5) return { text: 'Good', className: styles.meterGood, activeBars: 3 };
        return { text: 'Strong', className: styles.meterStrong, activeBars: 4 };
    };

    const strength = getStrengthTier();

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        if (!email.trim()) return setError('Please enter your email.');

        try {
            const res = await forgotPassword({ email: email.trim() }).unwrap();
            setStep(2);
            setCountdown(60);
            setSuccessMessage(res.message || 'If an account exists, a reset code has been sent.');
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to send reset code. Try again.'));
        }
    };

    const handleResendCode = async () => {
        if (countdown > 0 || isSending) return;
        setError(null);
        setSuccessMessage(null);

        try {
            const res = await forgotPassword({ email: email.trim() }).unwrap();
            setCountdown(60);
            setSuccessMessage(res.message || 'A new verification code has been sent.');
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to resend reset code. Try again.'));
        }
    };

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!otp.trim() || otp.length !== 6) {
            return setError('Please enter the complete 6-digit verification code.');
        }

        if (!passwordChecks.length) {
            return setError('Password must be between 8 and 128 characters long.');
        }

        if (!passwordChecks.hasUpper) {
            return setError('Password must contain at least one uppercase letter.');
        }

        if (!passwordChecks.hasLower) {
            return setError('Password must contain at least one lowercase letter.');
        }

        if (!passwordChecks.hasNumber) {
            return setError('Password must contain at least one number.');
        }

        if (!passwordChecks.hasSpecial) {
            return setError('Password must contain at least one special character.');
        }

        if (!passwordChecks.noSpaces) {
            return setError('Password cannot contain spaces.');
        }

        if (newPassword !== confirmPassword) {
            return setError('Passwords do not match.');
        }

        try {
            const res = await resetPassword({ email: email.trim(), otp: otp.trim(), newPassword }).unwrap();
            navigate('/login', { state: { successMessage: res.message }, replace: true });
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to reset password.'));
        }
    };

    return (
        <div className={styles.formWrapper}>
            <div className={styles.branding}>
                <h1 className={styles.title}>Reset Password</h1>
                <p className={styles.subtitle}>
                    {step === 1 ? (
                        'Enter your email to receive a code.'
                    ) : (
                        <>
                            Code sent to <span style={{ fontWeight: 600, color: '#111827' }}>{email}</span>.{' '}
                            <button
                                type="button"
                                onClick={() => {
                                    setStep(1);
                                    setError(null);
                                    setSuccessMessage(null);
                                }}
                                className={styles.resendLink}
                                style={{ fontSize: '0.85rem' }}
                            >
                                Change
                            </button>
                        </>
                    )}
                </p>
            </div>

            <form className={styles.form} onSubmit={step === 1 ? handleSendCode : handleReset}>
                {successMessage && (
                    <div className={styles.successBanner} role="status">
                        {successMessage}
                    </div>
                )}
                {error && (
                    <div className={styles.errorBanner} role="alert">
                        {error}
                    </div>
                )}

                {step === 1 ? (
                    <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor={fieldsId + '-email'}>
                            Email address
                        </label>
                        <input
                            id={fieldsId + '-email'}
                            autoComplete="email"
                            className={styles.input}
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                ) : (
                    <>
                        <div className={styles.inputGroup}>
                            <label className={styles.label} htmlFor={fieldsId + '-code'}>
                                6-digit code
                            </label>
                            <input
                                id={fieldsId + '-code'}
                                autoComplete="one-time-code"
                                inputMode="numeric"
                                className={styles.input}
                                type="text"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                                maxLength={6}
                                required
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label} htmlFor={fieldsId + '-new-password'}>
                                New password
                            </label>
                            <input
                                id={fieldsId + '-new-password'}
                                autoComplete="new-password"
                                className={styles.input}
                                type={showNewPassword ? 'text' : 'password'}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className={styles.iconBtn}
                                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowNewPassword(!showNewPassword)}
                            >
                                {showNewPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>

                        {/* Realtime Password Strength & Rule Checklist (Compact) */}
                        {newPassword.length > 0 && (
                            <div className={styles.passwordMeterContainer}>
                                <div className={styles.meterRow}>
                                    <span className={styles.meterHeaderTitle}>Security Level</span>
                                    <span className={`${styles.meterLabel}${strength.className}`}>{strength.text}</span>
                                </div>

                                <div className={styles.passwordMeter}>
                                    {[1, 2, 3, 4].map((index) => (
                                        <div
                                            key={index}
                                            className={`${styles.meterBar}${
                                                index <= strength.activeBars ? strength.className : ''
                                            }`}
                                        />
                                    ))}
                                </div>

                                {passedCount < 6 && (
                                    <ul className={styles.rulesList}>
                                        <li
                                            className={`${styles.ruleItem}${
                                                passwordChecks.length ? styles.rulePassed : ''
                                            }`}
                                        >
                                            <span className={styles.ruleIcon}>{passwordChecks.length ? '✓' : '•'}</span>{' '}
                                            8+ chars
                                        </li>
                                        <li
                                            className={`${styles.ruleItem}${
                                                passwordChecks.hasUpper ? styles.rulePassed : ''
                                            }`}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasUpper ? '✓' : '•'}
                                            </span>{' '}
                                            1 uppercase
                                        </li>
                                        <li
                                            className={`${styles.ruleItem}${
                                                passwordChecks.hasLower ? styles.rulePassed : ''
                                            }`}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasLower ? '✓' : '•'}
                                            </span>{' '}
                                            1 lowercase
                                        </li>
                                        <li
                                            className={`${styles.ruleItem}${
                                                passwordChecks.hasNumber ? styles.rulePassed : ''
                                            }`}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasNumber ? '✓' : '•'}
                                            </span>{' '}
                                            1 number
                                        </li>
                                        <li
                                            className={`${styles.ruleItem}${
                                                passwordChecks.hasSpecial ? styles.rulePassed : ''
                                            }`}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasSpecial ? '✓' : '•'}
                                            </span>{' '}
                                            1 symbol
                                        </li>
                                        <li
                                            className={`${styles.ruleItem}${
                                                passwordChecks.noSpaces ? styles.rulePassed : ''
                                            }`}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.noSpaces ? '✓' : '•'}
                                            </span>{' '}
                                            no spaces
                                        </li>
                                    </ul>
                                )}
                            </div>
                        )}

                        <div className={styles.inputGroup}>
                            <label className={styles.label} htmlFor={fieldsId + '-confirm-password'}>
                                Confirm new password
                            </label>
                            <input
                                id={fieldsId + '-confirm-password'}
                                autoComplete="new-password"
                                className={styles.input}
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className={styles.iconBtn}
                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                                {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                    </>
                )}

                <button type="submit" className={styles.primaryBtn} disabled={isSending || isResetting}>
                    <span>
                        {isSending
                            ? 'Sending...'
                            : isResetting
                              ? 'Resetting...'
                              : step === 1
                                ? 'Send Reset Code'
                                : 'Update Password'}
                    </span>
                </button>
            </form>

            {step === 2 && (
                <p className={styles.resendText}>
                    Didn't receive the code?{' '}
                    <button
                        type="button"
                        className={styles.resendLink}
                        onClick={handleResendCode}
                        disabled={countdown > 0 || isSending}
                        style={{
                            opacity: countdown > 0 ? 0.6 : 1,
                            cursor: countdown > 0 ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {isSending ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
                    </button>
                </p>
            )}

            <p className={styles.footerText} style={{ marginTop: '1.5rem' }}>
                Remembered it?{' '}
                <Link to="/login" className={styles.footerLink}>
                    Back to Login.
                </Link>
            </p>
        </div>
    );
};
