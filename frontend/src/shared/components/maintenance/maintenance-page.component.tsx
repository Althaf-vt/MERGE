import React, { useState } from 'react';
import LogoFull from '../../../assets/logos/merge-logo-full.svg';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { useLogoutUserMutation } from '../../../features/auth/api/auth.api';
import { AUTH_SESSION_RECOVERY_COPY } from '../../../features/auth/constants/auth-session.constant';
import { logout } from '../../../features/auth/slices/auth.slice';
import { resetAllApiCaches } from '../../api/base-api';
import type { PublicSettingsDto } from '../../types/public-settings.types';
import { getPlatformName, resolveBrandLogo } from '../../utils/public-settings.util';
import styles from './maintenance-page.module.css';

export interface MaintenancePageProps {
    publicSettings: PublicSettingsDto | null;
    maintenanceMessage: string;
    isRecoveringSession?: boolean;
    isCheckingStatus?: boolean;
    onRetryStatus: () => void;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
    publicSettings,
    maintenanceMessage,
    isRecoveringSession = false,
    isCheckingStatus = false,
    onRetryStatus,
}) => {
    const dispatch = useAppDispatch();
    const { isAuthenticated, isInitializing, user } = useAppSelector((state) => state.auth);
    const [logoutUser, { isLoading: isLoggingOut }] = useLogoutUserMutation();
    const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

    const platformName = getPlatformName(publicSettings);
    const { customLogoUrl, isCustomLogo, logoSrc } = resolveBrandLogo(publicSettings, failedLogoUrl, LogoFull);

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
            resetAllApiCaches(dispatch);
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
                        onError={() => {
                            if (isCustomLogo && customLogoUrl) {
                                setFailedLogoUrl(customLogoUrl);
                            }
                        }}
                    />
                </div>

                <div className={styles.statusBadge}>
                    {isRecoveringSession ? AUTH_SESSION_RECOVERY_COPY.STATUS : 'Scheduled Maintenance'}
                </div>

                <h1 id="maintenance-title" className={styles.title}>
                    {isRecoveringSession
                        ? AUTH_SESSION_RECOVERY_COPY.TITLE
                        : `${platformName} is temporarily under maintenance`}
                </h1>

                <p className={styles.message}>
                    {isRecoveringSession ? AUTH_SESSION_RECOVERY_COPY.MESSAGE : maintenanceMessage}
                </p>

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

                    {(isAuthenticated || isInitializing) && (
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
