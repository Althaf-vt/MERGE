import React, { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRegisterUserMutation } from '../api/auth.api';
import { setCredentials, setRegisteredEmail, setRegistrationStep } from '../slices/auth.slice';
import { useAppDispatch } from '../../../app/hooks';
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
    const fieldsId = useId();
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
        <div className={styles.glassCard}>
            <div className={styles.branding}>
                <h1 className={styles.title}>Create Account</h1>
                <p className={styles.subtitle}>Begin your journey to a meaningful connection.</p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
                {clientError && (
                    <div className={styles.errorBanner} role="alert">
                        {clientError}
                    </div>
                )}

                <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor={fieldsId + '-email'}>
                        Email address
                    </label>
                    <input
                        id={fieldsId + '-email'}
                        autoComplete="email"
                        type="email"
                        className={styles.input}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor={fieldsId + '-password'}>
                        Password
                    </label>
                    <input
                        id={fieldsId + '-password'}
                        autoComplete="new-password"
                        type={showPassword ? 'text' : 'password'}
                        className={styles.input}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <button
                        type="button"
                        className={styles.iconBtn}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                    >
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                </div>

                {password.length > 0 && (
                    <div className={styles.passwordSecurityModule}>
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

                        {passedCount < 6 && (
                            <ul className={styles.rulesList}>
                                <li className={passwordChecks.length ? styles.rulePassed : styles.rulePending}>
                                    <span className={styles.ruleIcon}>{passwordChecks.length ? '✓' : '•'}</span> 8+
                                    chars
                                </li>
                                <li className={passwordChecks.hasUpper ? styles.rulePassed : styles.rulePending}>
                                    <span className={styles.ruleIcon}>{passwordChecks.hasUpper ? '✓' : '•'}</span>{' '}
                                    Uppercase
                                </li>
                                <li className={passwordChecks.hasLower ? styles.rulePassed : styles.rulePending}>
                                    <span className={styles.ruleIcon}>{passwordChecks.hasLower ? '✓' : '•'}</span>{' '}
                                    Lowercase
                                </li>
                                <li className={passwordChecks.hasNumber ? styles.rulePassed : styles.rulePending}>
                                    <span className={styles.ruleIcon}>{passwordChecks.hasNumber ? '✓' : '•'}</span>{' '}
                                    Number
                                </li>
                                <li className={passwordChecks.hasSpecial ? styles.rulePassed : styles.rulePending}>
                                    <span className={styles.ruleIcon}>{passwordChecks.hasSpecial ? '✓' : '•'}</span>{' '}
                                    Special
                                </li>
                                <li className={passwordChecks.noSpaces ? styles.rulePassed : styles.rulePending}>
                                    <span className={styles.ruleIcon}>{passwordChecks.noSpaces ? '✓' : '•'}</span> No
                                    spaces
                                </li>
                            </ul>
                        )}
                    </div>
                )}

                <div className={styles.inputGroup}>
                    <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        className={styles.input}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm Password"
                        required
                    />
                    <button
                        type="button"
                        className={styles.iconBtn}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                        {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                </div>

                <button type="submit" className={styles.primaryBtn} disabled={isLoading}>
                    <span>{isLoading ? 'Creating account...' : 'Create Account'}</span>
                </button>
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
        </div>
    );
};
