import { useId, useState } from 'react';
import { useAppDispatch } from '../../../app/hooks';
import { useLoginUserMutation } from '../api/auth.api';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { resolveAuthenticatedDestination } from '../utils/auth-navigation.util';
import styles from './login-form.module.css';
import { setCredentials, setRegisteredEmail, setRegistrationStep } from '../slices/auth.slice';
import { GoogleAuthButton } from './google-auth.component';
import { ErrorCode } from '../../../shared/enums/ErrorCode';
import { getErrorCode, getErrorMessage } from '../../../shared/utils/error.util';
import { EyeIcon, EyeOffIcon } from './password-toggle-icons.component';

export const LoginForm = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const fieldsId = useId();
    const location = useLocation();

    const [login, { isLoading }] = useLoginUserMutation();
    const { publicSettings } = usePublicSettings();
    const isEmailLoginEnabled = publicSettings?.enableEmailLogin ?? true;
    const isGoogleLoginEnabled = publicSettings?.enableGoogleLogin ?? true;
    const allowRegistrations = publicSettings?.allowRegistrations ?? true;
    const requireProfileCompletion = publicSettings?.requireProfileCompletion ?? true;

    // Form State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [clientError, setClientError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(location.state?.successMessage || null);

    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setClientError(null);
        setSuccessMessage(null);

        if (!email || !password) {
            setClientError('Please fill in both fields.');
            return;
        }

        try {
            // 1. Call the backend API
            const response = await login({ email, password }).unwrap();
            if (!response.data) {
                throw new Error('Invalid login response payload.');
            }

            // 2. Save the tokens and user to the Redux store
            dispatch(
                setCredentials({
                    accessToken: response.data.accessToken,
                    user: response.data.user,
                }),
            );

            // 3. Redirect using the active profile-completion policy
            navigate(resolveAuthenticatedDestination(response.data.user, requireProfileCompletion), {
                replace: true,
            });
        } catch (err: unknown) {
            const errorCode = getErrorCode(err);

            // Route unverified accounts directly to OTP verification
            if (errorCode === ErrorCode.EMAIL_NOT_VERIFIED) {
                dispatch(setRegisteredEmail(email));
                dispatch(setRegistrationStep('OTP'));
                navigate(APP_ROUTES.PUBLIC.REGISTER);
                return;
            }

            // Fallback to domain error message, then generic message
            setClientError(getErrorMessage(err, 'Login failed. Please check your credentials.'));
        }
    };

    return (
        <div className={styles.formWrapper}>
            <div className={styles.branding}>
                <h1 className={styles.title}>Sign In</h1>
                <p className={styles.subtitle}>Welcome back. Connect with your match.</p>
            </div>

            {isEmailLoginEnabled ? (
                <form className={styles.form} onSubmit={handleSubmit}>
                    {successMessage && (
                        <div className={styles.successBanner} role="status">
                            {successMessage}
                        </div>
                    )}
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
                            className={styles.input}
                            type="email"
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
                            autoComplete="current-password"
                            className={styles.input}
                            type={showPassword ? 'text' : 'password'}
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

                    <div className={styles.forgotWrapper}>
                        <Link to={APP_ROUTES.PUBLIC.FORGOT_PASSWORD} className={styles.forgotLink}>
                            Forgot Password?
                        </Link>
                    </div>

                    <button type="submit" className={styles.primaryBtn} disabled={isLoading}>
                        <span>{isLoading ? 'Logging in...' : 'Sign In'}</span>
                    </button>
                </form>
            ) : (
                <div className={styles.errorBanner}>
                    {isGoogleLoginEnabled
                        ? 'Email sign-in is currently disabled. Please sign in with Google.'
                        : 'Sign-in is currently disabled by system policy.'}
                </div>
            )}

            {isEmailLoginEnabled && isGoogleLoginEnabled && (
                <div className={styles.divider}>
                    <span>or</span>
                </div>
            )}

            {isGoogleLoginEnabled && <GoogleAuthButton />}

            {allowRegistrations && (
                <p className={styles.footerText}>
                    Don't have an account?{' '}
                    <Link to={APP_ROUTES.PUBLIC.REGISTER} className={styles.footerLink}>
                        Register.
                    </Link>
                </p>
            )}
            <p className={styles.footerText}>
                Account suspended or need help signing in?{' '}
                <Link to={APP_ROUTES.SUPPORT.APPEAL} className={styles.footerLink}>
                    Submit an appeal.
                </Link>
            </p>
        </div>
    );
};
