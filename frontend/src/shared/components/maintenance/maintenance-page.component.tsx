import React, { useState } from 'react';
import LogoFull from '../../../assets/logos/merge-logo-full.svg';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { authApi, useLogoutUserMutation } from '../../../features/auth/api/auth.api';
import { logout } from '../../../features/auth/slices/auth.slice';
import { PUBLIC_SETTINGS_DEFAULTS } from '../../constants/public-settings.constant';
import type { PublicSettingsDto } from '../../types/public-settings.types';
import styles from './maintenance-page.module.css';

export interface MaintenancePageProps {
    publicSettings: PublicSettingsDto | null;
    maintenanceMessage: string;
    isCheckingStatus?: boolean;
    onRetryStatus: () => void;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
    publicSettings,
    maintenanceMessage,
    isCheckingStatus = false,
    onRetryStatus,
}) => {
    const dispatch = useAppDispatch();
    const { isAuthenticated, user } = useAppSelector((state) => state.auth);
    const [logoutUser, { isLoading: isLoggingOut }] = useLogoutUserMutation();
    const [logoLoadError, setLogoLoadError] = useState(false);

    const platformName = publicSettings?.platformName?.trim() || PUBLIC_SETTINGS_DEFAULTS.PLATFORM_NAME;
    const customLogoUrl = publicSettings?.logoUrl?.trim();
    const logoSrc = customLogoUrl && !logoLoadError ? customLogoUrl : LogoFull;

    const supportEmail = publicSettings?.supportEmail?.trim();
    const helpCenterUrl = publicSettings?.helpCenterUrl?.trim();
    const privacyPolicyUrl = publicSettings?.privacyPolicyUrl?.trim();
    const termsOfServiceUrl = publicSettings?.termsOfServiceUrl?.trim();

    const handleSignOut = async () => {
        try {
            await logoutUser().unwrap();
        } catch {
            // Best-effort server revocation; clear local session state either way.
        } finally {
            dispatch(logout());
            dispatch(authApi.util.resetApiState());
        }
    };

    return (
        <div className={styles.wrapper} role="main" aria-labelledby="maintenance-title">
            <section className={styles.card}>
                <div className={styles.brandWrap}>
                    <img
                        src={logoSrc}
                        alt={platformName}
                        className={styles.brandLogo}
                        onError={() => setLogoLoadError(true)}
                    />
                </div>

                <div className={styles.statusBadge}>Scheduled Maintenance</div>

                <h1 id="maintenance-title" className={styles.title}>
                    {platformName} is temporarily under maintenance
                </h1>

                <p className={styles.message}>{maintenanceMessage}</p>

                {isAuthenticated && user?.email && (
                    <div className={styles.sessionNotice}>
                        Your session remains active ({user.email}). Normal access will resume automatically once
                        maintenance ends.
                    </div>
                )}

                <div className={styles.actionsRow}>
                    <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={onRetryStatus}
                        disabled={isCheckingStatus}
                    >
                        {isCheckingStatus ? 'Checking Status...' : 'Check Status'}
                    </button>

                    {supportEmail && (
                        <a href={`mailto:${supportEmail}`} className={styles.secondaryBtn}>
                            Contact Support
                        </a>
                    )}

                    {isAuthenticated && (
                        <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={handleSignOut}
                            disabled={isLoggingOut}
                        >
                            {isLoggingOut ? 'Signing Out...' : 'Sign Out'}
                        </button>
                    )}
                </div>

                {(helpCenterUrl || privacyPolicyUrl || termsOfServiceUrl) && (
                    <div className={styles.linksRow}>
                        {helpCenterUrl && (
                            <a
                                href={helpCenterUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.footerLink}
                            >
                                Help Center
                            </a>
                        )}
                        {privacyPolicyUrl && (
                            <a
                                href={privacyPolicyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.footerLink}
                            >
                                Privacy Policy
                            </a>
                        )}
                        {termsOfServiceUrl && (
                            <a
                                href={termsOfServiceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.footerLink}
                            >
                                Terms of Service
                            </a>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
};
