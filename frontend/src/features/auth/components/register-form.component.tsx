import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRegisterUserMutation } from '../api/auth.api';
import { setCredentials, setRegisteredEmail, setRegistrationStep } from '../slices/auth.slice';
import { useAppDispatch } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { resolveAuthenticatedDestination } from '../utils/auth-navigation.util';
import styles from './register-form.module.css';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { GoogleAuthButton } from './google-auth.component';
import { EyeIcon, EyeOffIcon } from './password-toggle-icons.component';

export const RegisterForm = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { publicSettings } = usePublicSettings();
    const allowRegistrations = publicSettings?.allowRegistrations ?? true;
    const isGoogleLoginEnabled = publicSettings?.enableGoogleLogin ?? true;
    const requireProfileCompletion = publicSettings?.requireProfileCompletion ?? true;

    const [register, { isLoading }] = useRegisterUserMutation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [clientError, setClientError] = useState<string | null>(null);

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const reduced = useReducedMotion();

    const passwordChecks = {
        length: password.length >= 8 && password.length <= 128,
        hasUpper: /[A-Z]/.test(password),
        hasLower: /[a-z]/.test(password),
        hasNumber: /[0-9]/.test(password),
        hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password),
        noSpaces: password.length > 0 && !/\s/.test(password),
    };

    const passedCount = Object.values(passwordChecks).filter(Boolean).length;

    const getStrengthTier = () => {
        if (passedCount <= 2) return { text: 'Weak', className: styles.meterWeak, activeBars: 1 };
        if (passedCount <= 4) return { text: 'Fair', className: styles.meterFair, activeBars: 2 };
        if (passedCount === 5) return { text: 'Good', className: styles.meterGood, activeBars: 3 };
        return { text: 'Excellent', className: styles.meterStrong, activeBars: 4 };
    };

    const strength = getStrengthTier();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setClientError(null);

        if (!passwordChecks.length) {
            return setClientError('Password must be between 8 and 128 characters long.');
        }
        if (!passwordChecks.hasUpper) {
            return setClientError('Password must contain at least one uppercase letter.');
        }
        if (!passwordChecks.hasLower) {
            return setClientError('Password must contain at least one lowercase letter.');
        }
        if (!passwordChecks.hasNumber) {
            return setClientError('Password must contain at least one number.');
        }
        if (!passwordChecks.hasSpecial) {
            return setClientError('Password must contain at least one special character.');
        }
        if (!passwordChecks.noSpaces) {
            return setClientError('Password cannot contain spaces.');
        }
        if (password !== confirmPassword) {
            return setClientError('Passwords do not match.');
        }

        try {
            const response = await register({ email, password, confirmPassword }).unwrap();
            if (response.data?.accessToken && response.data?.user) {
                dispatch(
                    setCredentials({
                        accessToken: response.data.accessToken,
                        user: response.data.user,
                    }),
                );
                navigate(resolveAuthenticatedDestination(response.data.user, requireProfileCompletion), {
                    replace: true,
                });
                return;
            }

            dispatch(setRegisteredEmail(email));
            dispatch(setRegistrationStep('OTP'));
        } catch (err: unknown) {
            setClientError(getErrorMessage(err, 'Registration failed.'));
        }
    };

    if (!allowRegistrations) {
        return (
            <div className={styles.glassCard}>
                <div className={styles.branding}>
                    <h1 className={styles.title}>Registration Closed</h1>
                    <p className={styles.subtitle}>New user registration is currently disabled by system settings.</p>
                </div>
                <p className={styles.footerText}>
                    Already have an account?{' '}
                    <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.footerLink}>
                        Sign in
                    </Link>
                </p>
            </div>
        );
    }

    return (
        <motion.div
            className={styles.glassCard}
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.36, ease: EXPO_EASE }}
        >
            <div className={styles.branding}>
                <h1 className={styles.title}>Create Account</h1>
                <p className={styles.subtitle}>Begin your journey to a meaningful connection.</p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
                <AnimatePresence>
                    {clientError && (
                        <motion.div
                            key="register-error"
                            className={styles.errorBanner}
                            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                            transition={{ duration: reduced ? 0 : 0.2, ease: SILK_EASE }}
                        >
                            {clientError}
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className={styles.inputGroup}>
                    <input
                        type="email"
                        className={styles.input}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email Address"
                        required
                    />
                </div>

                <div className={styles.inputGroup}>
                    <input
                        type={showPassword ? 'text' : 'password'}
                        className={`${styles.input} ${styles.inputWithIcon}`}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        required
                    />
                    <motion.button
                        type="button"
                        className={styles.iconBtn}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        whileTap={reduced ? undefined : { scale: 0.9 }}
                    >
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </motion.button>
                </div>

                <AnimatePresence initial={false}>
                    {password.length > 0 && (
                        <motion.div
                            key="password-security-module"
                            className={styles.passwordSecurityModule}
                            initial={reduced ? false : { opacity: 0, height: 0, y: -4 }}
                            animate={{ opacity: 1, height: 'auto', y: 0 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0, y: -4 }}
                            transition={{ duration: reduced ? 0 : 0.24, ease: SILK_EASE }}
                            style={{ overflow: 'hidden' }}
                        >
                            <div className={styles.meterHeader}>
                                <span className={styles.meterTitle}>Security Level</span>
                                <span className={`${styles.meterLabel} ${strength.className}`}>{strength.text}</span>
                            </div>

                            <div className={styles.meterBars}>
                                {[1, 2, 3, 4].map((index) => (
                                    <div
                                        key={index}
                                        className={`${styles.meterSegment} ${
                                            index <= strength.activeBars ? strength.className : ''
                                        }`}
                                    />
                                ))}
                            </div>

                            <AnimatePresence initial={false}>
                                {passedCount < 6 && (
                                    <motion.ul
                                        key="password-rules"
                                        className={styles.rulesList}
                                        initial={reduced ? false : { opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                                        transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                    >
                                        <li className={passwordChecks.length ? styles.rulePassed : styles.rulePending}>
                                            <span className={styles.ruleIcon}>{passwordChecks.length ? '✓' : '•'}</span>{' '}
                                            8+ chars
                                        </li>
                                        <li
                                            className={passwordChecks.hasUpper ? styles.rulePassed : styles.rulePending}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasUpper ? '✓' : '•'}
                                            </span>{' '}
                                            Uppercase
                                        </li>
                                        <li
                                            className={passwordChecks.hasLower ? styles.rulePassed : styles.rulePending}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasLower ? '✓' : '•'}
                                            </span>{' '}
                                            Lowercase
                                        </li>
                                        <li
                                            className={
                                                passwordChecks.hasNumber ? styles.rulePassed : styles.rulePending
                                            }
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasNumber ? '✓' : '•'}
                                            </span>{' '}
                                            Number
                                        </li>
                                        <li
                                            className={
                                                passwordChecks.hasSpecial ? styles.rulePassed : styles.rulePending
                                            }
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.hasSpecial ? '✓' : '•'}
                                            </span>{' '}
                                            Special
                                        </li>
                                        <li
                                            className={passwordChecks.noSpaces ? styles.rulePassed : styles.rulePending}
                                        >
                                            <span className={styles.ruleIcon}>
                                                {passwordChecks.noSpaces ? '✓' : '•'}
                                            </span>{' '}
                                            No spaces
                                        </li>
                                    </motion.ul>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className={styles.inputGroup}>
                    <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        className={`${styles.input} ${styles.inputWithIcon}`}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm Password"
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

                <motion.button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={isLoading}
                    whileHover={isLoading || reduced ? undefined : { y: -1, scale: 1.01 }}
                    whileTap={isLoading || reduced ? undefined : { scale: 0.975 }}
                >
                    <span>{isLoading ? 'Creating account...' : 'Create Account'}</span>
                </motion.button>
            </form>

            {isGoogleLoginEnabled && (
                <>
                    <div className={styles.divider}>
                        <span>or</span>
                    </div>

                    <GoogleAuthButton mode="register" />
                </>
            )}

            <p className={styles.footerText}>
                Already have an account?{' '}
                <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.footerLink}>
                    Sign in
                </Link>
            </p>
        </motion.div>
    );
};
