import React, { useState } from 'react';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../../app/hooks';
import { useGoogleLoginMutation } from '../api/auth.api';
import { setCredentials } from '../slices/auth.slice';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { resolveAuthenticatedDestination } from '../utils/auth-navigation.util';
import styles from './google-auth.module.css';

export interface GoogleAuthButtonProps {
    mode?: 'login' | 'register';
}

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({ mode = 'login' }) => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const [googleLogin, { isLoading }] = useGoogleLoginMutation();
    const { publicSettings } = usePublicSettings();
    const isGoogleLoginEnabled = publicSettings?.enableGoogleLogin ?? true;
    const allowRegistrations = publicSettings?.allowRegistrations ?? true;
    const requireProfileCompletion = publicSettings?.requireProfileCompletion ?? true;
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    if (!isGoogleLoginEnabled || (mode === 'register' && !allowRegistrations)) {
        return null;
    }

    const handleSuccess = async (credentialResponse: CredentialResponse) => {
        setErrorMessage(null);
        const idToken = credentialResponse.credential;

        if (!idToken) {
            setErrorMessage('Failed to retrieve token from Google.');
            return;
        }

        try {
            const response = await googleLogin({ idToken }).unwrap();
            if (!response.data) {
                throw new Error('Invalid Google authentication payload.');
            }

            dispatch(
                setCredentials({
                    accessToken: response.data.accessToken,
                    user: response.data.user,
                }),
            );

            // Redirect according to the active profile-completion policy
            navigate(resolveAuthenticatedDestination(response.data.user, requireProfileCompletion), {
                replace: true,
            });
        } catch (err: unknown) {
            setErrorMessage(getErrorMessage(err, 'Google authentication failed.'));
        }
    };

    return (
        <div className={styles.container}>
            {errorMessage && <p className={styles.errorText}>{errorMessage}</p>}
            <div className={styles.googleWrapper}>
                <GoogleLogin
                    onSuccess={handleSuccess}
                    onError={() => setErrorMessage('Google Sign-In failed or was closed.')}
                    theme="outline"
                    size="large"
                    shape="pill"
                    width="350"
                    text="continue_with"
                />
            </div>
            {isLoading && <p className={styles.loadingText}>Signing you in...</p>}
        </div>
    );
};
