import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useForgotPasswordMutation, useResetPasswordMutation } from '../api/auth.api';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './login-form.module.css';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { EyeIcon, EyeOffIcon } from './password-toggle-icons.component';

export const ForgotPassword = () => {
    const navigate = useNavigate();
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
    const reduced = useReducedMotion();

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
            setSuccessMessage(res.message || 'Reset code sent if an account exists.');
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
            navigate(APP_ROUTES.PUBLIC.LOGIN, { state: { successMessage: res.message }, replace: true });
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to reset password.'));
        }
    };

    return (
        <motion.div
            className={styles.formWrapper}
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.36, ease: EXPO_EASE }}
        >
            <div className={styles.branding}>
                <h1 className={styles.title}>Reset Password</h1>
                <AnimatePresence mode="wait">
                    <motion.p
                        key={`fp-subtitle-${step}`}
                        className={styles.subtitle}
                        initial={reduced ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                    >
                        {step === 1 ? (
                            'Enter your email to receive a reset code.'
                        ) : (
                            <span className={styles.sentToLine}>
                                <span>Sent to</span>
                                <span className={styles.sentToEmail}>{email}</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStep(1);
                                        setError(null);
                                        setSuccessMessage(null);
                                    }}
                                    className={styles.resendLink}
                                    style={{ fontSize: 'inherit', flexShrink: 0 }}
                                >
                                    Change
                                </button>
                            </span>
                        )}
                    </motion.p>
                </AnimatePresence>
            </div>

            <form className={styles.form} onSubmit={step === 1 ? handleSendCode : handleReset}>
                <AnimatePresence>
                    {successMessage && (
                        <motion.div
                            key="fp-success"
                            className={styles.successBanner}
                            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                            transition={{ duration: reduced ? 0 : 0.2, ease: SILK_EASE }}
                        >
                            {successMessage}
                        </motion.div>
                    )}
                    {error && (
                        <motion.div
                            key="fp-error"
                            className={styles.errorBanner}
                            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                            transition={{ duration: reduced ? 0 : 0.2, ease: SILK_EASE }}
                        >
                            {error}
                        </motion.div>
                    )}
                </AnimatePresence>

                <AnimatePresence mode="wait">
                    {step === 1 ? (
                        <motion.div
                            key="fp-step-1"
                            className={styles.inputGroup}
                            initial={reduced ? false : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: reduced ? 0 : 0.22, ease: SILK_EASE }}
                        >
                            <input
                                className={styles.input}
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email Address"
                                required
                            />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="fp-step-2"
                            className={styles.stepFields}
                            initial={reduced ? false : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: reduced ? 0 : 0.22, ease: SILK_EASE }}
                        >
                            <div className={styles.inputGroup}>
                                <input
                                    className={styles.input}
                                    type="text"
                                    inputMode="numeric"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="6-digit Code"
                                    maxLength={6}
                                    required
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <input
                                    className={`${styles.input} ${styles.inputWithIcon}`}
                                    type={showNewPassword ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="New Password"
                                    required
                                />
                                <motion.button
                                    type="button"
                                    className={styles.iconBtn}
                                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    whileTap={reduced ? undefined : { scale: 0.9 }}
                                >
                                    {showNewPassword ? <EyeOffIcon /> : <EyeIcon />}
                                </motion.button>
                            </div>

                            {/* Realtime Password Strength & Rule Checklist (Compact) */}
                            <AnimatePresence initial={false}>
                                {newPassword.length > 0 && (
                                    <motion.div
                                        key="fp-password-meter"
                                        className={styles.passwordMeterContainer}
                                        initial={reduced ? false : { opacity: 0, height: 0, y: -4 }}
                                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                                        exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0, y: -4 }}
                                        transition={{ duration: reduced ? 0 : 0.24, ease: SILK_EASE }}
                                        style={{ overflow: 'hidden' }}
                                    >
                                        <div className={styles.meterRow}>
                                            <span className={styles.meterHeaderTitle}>Security Level</span>
                                            <span className={`${styles.meterLabel} ${strength.className}`}>
                                                {strength.text}
                                            </span>
                                        </div>

                                        <div className={styles.passwordMeter}>
                                            {[1, 2, 3, 4].map((index) => (
                                                <div
                                                    key={index}
                                                    className={`${styles.meterBar} ${
                                                        index <= strength.activeBars ? strength.className : ''
                                                    }`}
                                                />
                                            ))}
                                        </div>

                                        <AnimatePresence initial={false}>
                                            {passedCount < 6 && (
                                                <motion.ul
                                                    key="fp-password-rules"
                                                    className={styles.rulesList}
                                                    initial={reduced ? false : { opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                                                    transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                                >
                                                    <li
                                                        className={`${styles.ruleItem} ${
                                                            passwordChecks.length ? styles.rulePassed : ''
                                                        }`}
                                                    >
                                                        <span className={styles.ruleIcon}>
                                                            {passwordChecks.length ? '✓' : '•'}
                                                        </span>{' '}
                                                        8+ chars
                                                    </li>
                                                    <li
                                                        className={`${styles.ruleItem} ${
                                                            passwordChecks.hasUpper ? styles.rulePassed : ''
                                                        }`}
                                                    >
                                                        <span className={styles.ruleIcon}>
                                                            {passwordChecks.hasUpper ? '✓' : '•'}
                                                        </span>{' '}
                                                        1 uppercase
                                                    </li>
                                                    <li
                                                        className={`${styles.ruleItem} ${
                                                            passwordChecks.hasLower ? styles.rulePassed : ''
                                                        }`}
                                                    >
                                                        <span className={styles.ruleIcon}>
                                                            {passwordChecks.hasLower ? '✓' : '•'}
                                                        </span>{' '}
                                                        1 lowercase
                                                    </li>
                                                    <li
                                                        className={`${styles.ruleItem} ${
                                                            passwordChecks.hasNumber ? styles.rulePassed : ''
                                                        }`}
                                                    >
                                                        <span className={styles.ruleIcon}>
                                                            {passwordChecks.hasNumber ? '✓' : '•'}
                                                        </span>{' '}
                                                        1 number
                                                    </li>
                                                    <li
                                                        className={`${styles.ruleItem} ${
                                                            passwordChecks.hasSpecial ? styles.rulePassed : ''
                                                        }`}
                                                    >
                                                        <span className={styles.ruleIcon}>
                                                            {passwordChecks.hasSpecial ? '✓' : '•'}
                                                        </span>{' '}
                                                        1 symbol
                                                    </li>
                                                    <li
                                                        className={`${styles.ruleItem} ${
                                                            passwordChecks.noSpaces ? styles.rulePassed : ''
                                                        }`}
                                                    >
                                                        <span className={styles.ruleIcon}>
                                                            {passwordChecks.noSpaces ? '✓' : '•'}
                                                        </span>{' '}
                                                        no spaces
                                                    </li>
                                                </motion.ul>
                                            )}
                                        </AnimatePresence>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className={styles.inputGroup}>
                                <input
                                    className={`${styles.input} ${styles.inputWithIcon}`}
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Confirm New Password"
                                    required
                                />
                                <motion.button
                                    type="button"
                                    className={styles.iconBtn}
                                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    whileTap={reduced ? undefined : { scale: 0.9 }}
                                >
                                    {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                                </motion.button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={isSending || isResetting}
                    whileHover={isSending || isResetting || reduced ? undefined : { y: -1, scale: 1.01 }}
                    whileTap={isSending || isResetting || reduced ? undefined : { scale: 0.975 }}
                >
                    <span>
                        {isSending
                            ? 'Sending...'
                            : isResetting
                              ? 'Resetting...'
                              : step === 1
                                ? 'Send Reset Code'
                                : 'Update Password'}
                    </span>
                </motion.button>
            </form>

            <AnimatePresence>
                {step === 2 && (
                    <motion.p
                        key="fp-resend"
                        className={styles.resendText}
                        initial={reduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: SILK_EASE }}
                    >
                        Didn't receive the code?{' '}
                        <button
                            type="button"
                            className={styles.resendLink}
                            onClick={handleResendCode}
                            disabled={countdown > 0 || isSending}
                            style={{
                                fontVariantNumeric: 'tabular-nums',
                                opacity: countdown > 0 ? 0.6 : 1,
                                cursor: countdown > 0 ? 'not-allowed' : 'pointer',
                            }}
                        >
                            {isSending ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
                        </button>
                    </motion.p>
                )}
            </AnimatePresence>

            <p className={styles.footerText} style={{ marginTop: '1.25rem' }}>
                Remembered it?{' '}
                <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.footerLink}>
                    Back to Sign In
                </Link>
            </p>
        </motion.div>
    );
};
