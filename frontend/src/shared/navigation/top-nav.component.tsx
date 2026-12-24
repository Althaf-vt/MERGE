import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { APP_ROUTES } from '../constants/app-routes.constant';
import styles from './top-nav.module.css';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../features/auth/slices/auth.slice';
import { useLogoutUserMutation } from '../../features/auth/api/auth.api';
import { useGetUnreadCountQuery } from '../../features/chat/api/chat.api';
import { resetAllApiCaches } from '../api/base-api';
import { usePublicSettings } from '../hooks/use-public-settings.hook';
import { getPlatformName, resolveBrandLogo } from '../utils/public-settings.util';
import { EXPO_EASE } from '../components/motion';

import LogoFull from '../../assets/logos/merge-logo-full.svg';

export const TopNav = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const reduced = useReducedMotion();

    const { isAuthenticated, isInitializing } = useAppSelector((state) => state.auth);
    const [logoutUser, { isLoading }] = useLogoutUserMutation();
    const { data: unreadCountResponse } = useGetUnreadCountQuery(undefined, {
        skip: !isAuthenticated,
    });
    const unreadCount = unreadCountResponse?.data?.totalUnreadCount ?? 0;
    const { publicSettings } = usePublicSettings();

    const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
    const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const mobileMenuOpen = menuOpenPath === location.pathname;

    const platformName = getPlatformName(publicSettings);
    const platformDescription = publicSettings?.platformDescription?.trim() || platformName;
    const { customLogoUrl, isCustomLogo, logoSrc } = resolveBrandLogo(publicSettings, failedLogoUrl, LogoFull);

    const showCoachingLink = publicSettings ? publicSettings.scenePartnerEnabled : true;
    const showLumenLink = publicSettings ? publicSettings.lumenEnabled : true;
    const showRegisterButton = publicSettings ? publicSettings.allowRegistrations : true;
    const supportEmail = publicSettings?.supportEmail?.trim();
    const supportHref = publicSettings?.helpCenterUrl?.trim() || (supportEmail ? `mailto:${supportEmail}` : '');

    // Close mobile drawer on Escape key
    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpenPath(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const handleLogout = async () => {
        setMenuOpenPath(null);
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

    const isRouteActive = (path: string, prefix?: string) => {
        if (prefix) return location.pathname.startsWith(prefix);
        return location.pathname === path;
    };

    const navItems = isAuthenticated
        ? [
            { label: 'Discover', to: APP_ROUTES.APP.DISCOVERY, prefix: '/discovery' },
            { label: 'Connections', to: APP_ROUTES.APP.CONNECTIONS, prefix: '/connections' },
            { label: 'Messages', to: APP_ROUTES.APP.MESSAGES, prefix: '/messages', badge: unreadCount },
            ...(showCoachingLink
                ? [{ label: 'Coaching', to: APP_ROUTES.APP.SCENE_PARTNER, prefix: '/scene-partner' }]
                : []),
            ...(showLumenLink ? [{ label: 'Lumen', to: APP_ROUTES.APP.LUMEN, prefix: '/lumen' }] : []),
            { label: 'Account', to: APP_ROUTES.PROFILE.EDIT, prefix: '/profile' },
            { label: 'Support', to: APP_ROUTES.SUPPORT.CENTER, prefix: '/support' },
        ]
        : [];

    const renderSupportLink = (className: string) => {
        if (!supportHref) return null;
        return (
            <a
                href={supportHref}
                target={supportHref.startsWith('mailto:') ? undefined : '_blank'}
                rel={supportHref.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                className={className}
            >
                Support
            </a>
        );
    };

    return (
        <header className={styles.navWrapper}>
            <nav className={styles.navContainer} aria-label="Primary navigation">
                {/* Left: Brand Logo */}
                <Link
                    to={APP_ROUTES.PUBLIC.LANDING}
                    className={styles.logoLink}
                    aria-label={platformName}
                    title={platformDescription}
                >
                    <img
                        src={logoSrc}
                        alt={platformName}
                        className={isCustomLogo ? styles.customLogoImage : styles.logoImage}
                        onError={() => {
                            if (isCustomLogo && customLogoUrl) {
                                setFailedLogoUrl(customLogoUrl);
                            }
                        }}
                    />
                </Link>

                {/* Center: Structured Navigation Links (Desktop) */}
                {isAuthenticated ? (
                    <div className={styles.navLinks} onMouseLeave={() => setHoveredIndex(null)}>
                        {navItems.map((item, idx) => {
                            const active = isRouteActive(item.to, item.prefix);
                            return (
                                <Link
                                    key={item.to}
                                    to={item.to}
                                    onMouseEnter={() => setHoveredIndex(idx)}
                                    onFocus={() => setHoveredIndex(idx)}
                                    onBlur={() => setHoveredIndex(null)}
                                    className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {active &&
                                        (reduced ? (
                                            <span className={styles.navActivePill} aria-hidden="true" />
                                        ) : (
                                            <motion.span
                                                layoutId="top-nav-active-pill"
                                                className={styles.navActivePill}
                                                transition={{
                                                    type: 'spring',
                                                    stiffness: 320,
                                                    damping: 24,
                                                    mass: 0.9,
                                                }}
                                                aria-hidden="true"
                                            />
                                        ))}
                                    {!reduced && hoveredIndex === idx && !active && (
                                        <motion.span
                                            layoutId="top-nav-hover-pill"
                                            className={styles.navHoverPill}
                                            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className={styles.navLinkContent}>
                                        <span>{item.label}</span>
                                        {item.badge !== undefined && item.badge > 0 && (
                                            <span
                                                className={styles.unreadBadge}
                                                aria-label={`${item.badge} unread messages`}
                                            >
                                                {item.badge > 99 ? '99+' : item.badge}
                                            </span>
                                        )}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className={styles.navLinks}>{renderSupportLink(styles.navLink)}</div>
                )}

                {/* Right: Auth Actions & Mobile Toggle */}
                <div className={styles.navRight}>
                    {isInitializing ? (
                        <div className={styles.authSkeleton} />
                    ) : isAuthenticated ? (
                        <button
                            type="button"
                            onClick={handleLogout}
                            className={`${styles.logoutBtn} ${styles.desktopOnly}`}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Logging out...' : 'Logout'}
                        </button>
                    ) : (
                        <div className={styles.guestActions}>
                            <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.textBtn}>
                                Login
                            </Link>
                            {showRegisterButton && (
                                <Link to={APP_ROUTES.PUBLIC.REGISTER} className={styles.primaryBtn}>
                                    Register
                                </Link>
                            )}
                        </div>
                    )}

                    {/* Mobile Menu Trigger (visible <= 960px) */}
                    {(isAuthenticated || supportHref) && (
                        <button
                            type="button"
                            className={styles.mobileToggle}
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-primary-nav"
                            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                            onClick={() =>
                                setMenuOpenPath((prev) => (prev === location.pathname ? null : location.pathname))
                            }
                        >
                            <span className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.lineTopOpen : ''}`} />
                            <span
                                className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.lineBottomOpen : ''}`}
                            />
                        </button>
                    )}
                </div>
            </nav>

            {/* Mobile Dropdown Menu */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        id="mobile-primary-nav"
                        className={styles.mobileDrawer}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.24, ease: EXPO_EASE }}
                    >
                        {isAuthenticated ? (
                            <>
                                <div className={styles.mobileLinksGrid}>
                                    {navItems.map((item) => {
                                        const active = isRouteActive(item.to, item.prefix);
                                        return (
                                            <Link
                                                key={item.to}
                                                to={item.to}
                                                className={`${styles.mobileNavLink} ${active ? styles.mobileNavLinkActive : ''}`}
                                                aria-current={active ? 'page' : undefined}
                                            >
                                                <span>{item.label}</span>
                                                {item.badge !== undefined && item.badge > 0 && (
                                                    <span className={styles.unreadBadge}>
                                                        {item.badge > 99 ? '99+' : item.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                                <div className={styles.mobileDrawerFooter}>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className={styles.mobileLogoutBtn}
                                        disabled={isLoading}
                                    >
                                        {isLoading ? 'Logging out...' : 'Logout'}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className={styles.mobileLinksGrid}>
                                {renderSupportLink(styles.mobileNavLink)}
                                <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.mobileNavLink}>
                                    Login
                                </Link>
                                {showRegisterButton && (
                                    <Link to={APP_ROUTES.PUBLIC.REGISTER} className={styles.mobilePrimaryBtn}>
                                        Register
                                    </Link>
                                )}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
};
