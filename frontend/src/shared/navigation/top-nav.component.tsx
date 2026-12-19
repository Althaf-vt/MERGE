import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useNavigationDisclosure } from './use-navigation-disclosure.hook';
import { APP_ROUTES } from '../constants/app-routes.constant';
import styles from './top-nav.module.css';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../features/auth/slices/auth.slice';
import { useLogoutUserMutation } from '../../features/auth/api/auth.api';
import { useGetUnreadCountQuery } from '../../features/chat/api/chat.api';
import { resetAllApiCaches } from '../api/base-api';
import { usePublicSettings } from '../hooks/use-public-settings.hook';
import { getPlatformName, resolveBrandLogo } from '../utils/public-settings.util';

// 1. Import the full logo with the text
import LogoFull from '../../assets/logos/merge-logo-full.svg';

export const TopNav = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const menu = useNavigationDisclosure();

    // Pull authentication state directly from Redux
    const { isAuthenticated, isInitializing } = useAppSelector((state) => state.auth);

    // Logout mutation hook
    const [logoutUser, { isLoading }] = useLogoutUserMutation();
    const { data: unreadCountResponse } = useGetUnreadCountQuery(undefined, {
        skip: !isAuthenticated,
    });
    const unreadCount = unreadCountResponse?.data?.totalUnreadCount ?? 0;
    const { publicSettings } = usePublicSettings();
    const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

    const platformName = getPlatformName(publicSettings);
    const platformDescription = publicSettings?.platformDescription?.trim() || platformName;
    const { customLogoUrl, isCustomLogo, logoSrc } = resolveBrandLogo(publicSettings, failedLogoUrl, LogoFull);

    const showCoachingLink = publicSettings ? publicSettings.scenePartnerEnabled : true;
    const showLumenLink = publicSettings ? publicSettings.lumenEnabled : true;
    const showRegisterButton = publicSettings ? publicSettings.allowRegistrations : true;
    const safetyHref = publicSettings?.privacyPolicyUrl?.trim() || '';
    const supportEmail = publicSettings?.supportEmail?.trim();
    const supportHref = publicSettings?.helpCenterUrl?.trim() || (supportEmail ? `mailto:${supportEmail}` : '');

    const handleLogout = async () => {
        try {
            await logoutUser().unwrap();
        } catch (err: unknown) {
            console.error('Logout failed on server:', err instanceof Error ? err.message : String(err));
        } finally {
            dispatch(logout());
            resetAllApiCaches(dispatch);
            navigate(APP_ROUTES.PUBLIC.LOGIN, { replace: true });
        }
    };

    return (
        <nav className={styles.navContainer} aria-label="Main navigation" onKeyDown={menu.close}>
            <div className={styles.logoContainer}>
                <Link
                    to={APP_ROUTES.PUBLIC.LANDING}
                    className={styles.logoLink}
                    aria-label={platformName}
                    title={platformDescription}
                >
                    <img
                        src={logoSrc}
                        alt={platformName}
                        className={styles.logoImage}
                        data-custom={isCustomLogo}
                        onError={() => {
                            if (isCustomLogo && customLogoUrl) {
                                setFailedLogoUrl(customLogoUrl);
                            }
                        }}
                    />
                </Link>
            </div>
            <button
                type="button"
                className={styles.menuButton}
                id={menu.triggerId}
                aria-expanded={menu.isOpen}
                aria-controls={menu.panelId}
                aria-label={unreadCount > 0 ? `Menu, ${unreadCount} unread messages` : undefined}
                onClick={menu.toggle}
            >
                Menu
                {unreadCount > 0 && <span className={styles.unreadDot} aria-hidden="true" />}
            </button>
            <div id={menu.panelId} className={styles.navLeft} data-expanded={menu.isOpen} onClick={menu.close}>
                {isAuthenticated && (
                    <>
                        <NavLink to={APP_ROUTES.APP.DISCOVERY} className={styles.navLink}>
                            Discover
                        </NavLink>
                        <NavLink to={APP_ROUTES.APP.CONNECTIONS} className={styles.navLink}>
                            Connections
                        </NavLink>
                        <NavLink to={APP_ROUTES.APP.MESSAGES} className={styles.navLink}>
                            <span className={styles.navLinkWithBadge}>
                                Messages
                                {unreadCount > 0 && (
                                    <span className={styles.unreadBadge} aria-label={`${unreadCount} unread messages`}>
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </span>
                        </NavLink>
                        {showCoachingLink && (
                            <NavLink to={APP_ROUTES.APP.SCENE_PARTNER} className={styles.navLink}>
                                Coaching
                            </NavLink>
                        )}
                        {showLumenLink && (
                            <NavLink to={APP_ROUTES.APP.LUMEN} className={styles.navLink}>
                                Lumen
                            </NavLink>
                        )}
                        <NavLink to={APP_ROUTES.PROFILE.EDIT} className={styles.navLink}>
                            Account
                        </NavLink>
                    </>
                )}
                {safetyHref ? (
                    <a href={safetyHref} target="_blank" rel="noopener noreferrer" className={styles.navLink}>
                        Safety
                    </a>
                ) : (
                    <span className={styles.navLink}>Safety</span>
                )}
                {isAuthenticated ? (
                    <NavLink to={APP_ROUTES.SUPPORT.CENTER} className={styles.navLink}>
                        Support
                    </NavLink>
                ) : supportHref ? (
                    <a
                        href={supportHref}
                        target={supportHref.startsWith('mailto:') ? undefined : '_blank'}
                        rel={supportHref.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                        className={styles.navLink}
                    >
                        Support
                    </a>
                ) : (
                    <span className={styles.navLink}>Support</span>
                )}
            </div>
            <div className={styles.authAction}>
                {isInitializing ? (
                    <div style={{ minWidth: '80px', height: '36px' }} />
                ) : isAuthenticated ? (
                    <button type="button" onClick={handleLogout} className={styles.logoutBtn} disabled={isLoading}>
                        {isLoading ? 'Logging out...' : 'Logout'}
                    </button>
                ) : (
                    <>
                        <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.textBtn}>
                            Login
                        </Link>
                        {showRegisterButton && (
                            <Link to={APP_ROUTES.PUBLIC.REGISTER} className={styles.primaryBtn}>
                                Register
                            </Link>
                        )}
                    </>
                )}
            </div>
        </nav>
    );
};
