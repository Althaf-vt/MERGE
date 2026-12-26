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
import { EXPO_EASE, SILK_EASE } from '../components/motion';
import { ConfirmModal } from '../components/ui/modal/confirm-modal.component';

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
    const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
    const mobileMenuOpen = menuOpenPath === location.pathname;

    const platformName = getPlatformName(publicSettings);
    const platformDescription = publicSettings?.platformDescription?.trim() || platformName;
    const { customLogoUrl, isCustomLogo, logoSrc } = resolveBrandLogo(publicSettings, failedLogoUrl, LogoFull);

    const showCoachingLink = publicSettings ? publicSettings.scenePartnerEnabled : true;
    const showLumenLink = publicSettings ? publicSettings.lumenEnabled : true;
    const showRegisterButton = publicSettings ? publicSettings.allowRegistrations : true;

    // Close mobile drawer on Escape key & lock body scroll while open
    useEffect(() => {
        if (!mobileMenuOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpenPath(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [mobileMenuOpen]);

    const handleLogout = async () => {
        setMenuOpenPath(null);
        setIsLogoutConfirmOpen(false);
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

    const renderMobileIcon = (prefix: string) => {
        const common = {
            width: 16,
            height: 16,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 2,
            strokeLinecap: 'round' as const,
            strokeLinejoin: 'round' as const,
        };
        switch (prefix) {
            case '/discovery':
                return (
                    <svg {...common}>
                        <circle cx="12" cy="12" r="10" />
                        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                    </svg>
                );
            case '/connections':
                return (
                    <svg {...common}>
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                );
            case '/messages':
                return (
                    <svg {...common}>
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                );
            case '/scene-partner':
                return (
                    <svg {...common}>
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                        <line x1="12" y1="19" x2="12" y2="23" />
                        <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                );
            case '/lumen':
                return (
                    <svg {...common}>
                        <path d="M12 3l1.9 4.8L19 9.7l-5.1 1.9L12 16.5l-1.9-4.9L5 9.7l5.1-1.9L12 3z" />
                        <path d="M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9L5 17z" />
                    </svg>
                );
            case '/profile':
                return (
                    <svg {...common}>
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                    </svg>
                );
            default:
                return (
                    <svg {...common}>
                        <circle cx="12" cy="12" r="10" />
                        <circle cx="12" cy="12" r="4" />
                        <line x1="4.93" y1="4.93" x2="9.17" y2="9.17" />
                        <line x1="14.83" y1="14.83" x2="19.07" y2="19.07" />
                        <line x1="14.83" y1="9.17" x2="19.07" y2="4.93" />
                        <line x1="4.93" y1="19.07" x2="9.17" y2="14.83" />
                    </svg>
                );
        }
    };

    const [guestHoveredKey, setGuestHoveredKey] = useState<'support' | 'login' | null>(null);
    const isSupportActive = location.pathname === APP_ROUTES.SUPPORT.APPEAL;
    const isLoginActive = location.pathname === APP_ROUTES.PUBLIC.LOGIN;
    const isRegisterActive = location.pathname === APP_ROUTES.PUBLIC.REGISTER;

    return (
        <>
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        className={styles.mobileBackdrop}
                        onClick={() => setMenuOpenPath(null)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: SILK_EASE }}
                        aria-hidden="true"
                    />
                )}
            </AnimatePresence>

            <header className={styles.navWrapper}>
                <motion.nav
                    className={styles.navContainer}
                    aria-label="Primary navigation"
                    initial={reduced ? false : { opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, ease: EXPO_EASE }}
                >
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
                    {isAuthenticated && (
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
                                                        damping: 26,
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
                                            <AnimatePresence>
                                                {item.badge !== undefined && item.badge > 0 && (
                                                    <motion.span
                                                        key="nav-unread-badge"
                                                        className={styles.unreadBadge}
                                                        aria-label={`${item.badge} unread messages`}
                                                        initial={reduced ? false : { scale: 0.7, opacity: 0 }}
                                                        animate={{ scale: 1, opacity: 1 }}
                                                        exit={reduced ? { opacity: 0 } : { scale: 0.7, opacity: 0 }}
                                                        transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                                    >
                                                        {item.badge > 99 ? '99+' : item.badge}
                                                    </motion.span>
                                                )}
                                            </AnimatePresence>
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    {/* Right: Auth Actions & Mobile Toggle */}
                    <div className={styles.navRight}>
                        {isInitializing ? (
                            <div className={styles.authSkeleton} />
                        ) : isAuthenticated ? (
                            <motion.button
                                type="button"
                                onClick={() => setIsLogoutConfirmOpen(true)}
                                className={`${styles.logoutBtn} ${styles.desktopOnly}`}
                                disabled={isLoading}
                                whileHover={isLoading || reduced ? undefined : { y: -1 }}
                                whileTap={isLoading || reduced ? undefined : { scale: 0.97 }}
                            >
                                {isLoading ? 'Logging out...' : 'Log Out'}
                            </motion.button>
                        ) : (
                            <div className={styles.guestActions} onMouseLeave={() => setGuestHoveredKey(null)}>
                                <Link
                                    to={APP_ROUTES.SUPPORT.APPEAL}
                                    className={`${styles.navLink} ${styles.desktopOnly} ${isSupportActive ? styles.navLinkActive : ''}`}
                                    aria-current={isSupportActive ? 'page' : undefined}
                                    onMouseEnter={() => setGuestHoveredKey('support')}
                                    onFocus={() => setGuestHoveredKey('support')}
                                    onBlur={() => setGuestHoveredKey(null)}
                                >
                                    {isSupportActive && (
                                        <motion.span
                                            layoutId="top-nav-guest-active-pill"
                                            className={styles.navActivePill}
                                            transition={
                                                reduced
                                                    ? { duration: 0 }
                                                    : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                            }
                                            aria-hidden="true"
                                        />
                                    )}
                                    {!reduced && guestHoveredKey === 'support' && !isSupportActive && (
                                        <motion.span
                                            layoutId="top-nav-guest-hover-pill"
                                            className={styles.navHoverPill}
                                            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className={styles.navLinkContent}>Support</span>
                                </Link>
                                <span className={`${styles.guestDivider} ${styles.desktopOnly}`} aria-hidden="true" />
                                <Link
                                    to={APP_ROUTES.PUBLIC.LOGIN}
                                    className={`${styles.navLink} ${isLoginActive ? styles.navLinkActive : ''}`}
                                    aria-current={isLoginActive ? 'page' : undefined}
                                    onMouseEnter={() => setGuestHoveredKey('login')}
                                    onFocus={() => setGuestHoveredKey('login')}
                                    onBlur={() => setGuestHoveredKey(null)}
                                >
                                    {isLoginActive && (
                                        <motion.span
                                            layoutId="top-nav-guest-active-pill"
                                            className={styles.navActivePill}
                                            transition={
                                                reduced
                                                    ? { duration: 0 }
                                                    : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                            }
                                            aria-hidden="true"
                                        />
                                    )}
                                    {!reduced && guestHoveredKey === 'login' && !isLoginActive && (
                                        <motion.span
                                            layoutId="top-nav-guest-hover-pill"
                                            className={styles.navHoverPill}
                                            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className={styles.navLinkContent}>Login</span>
                                </Link>
                                {showRegisterButton && (
                                    <motion.div
                                        whileHover={reduced ? undefined : { y: -1, scale: 1.02 }}
                                        whileTap={reduced ? undefined : { scale: 0.97 }}
                                    >
                                        <Link
                                            to={APP_ROUTES.PUBLIC.REGISTER}
                                            className={`${styles.primaryBtn} ${isRegisterActive ? styles.primaryBtnActive : ''}`}
                                            aria-current={isRegisterActive ? 'page' : undefined}
                                        >
                                            Register
                                        </Link>
                                    </motion.div>
                                )}
                            </div>
                        )}

                        {/* Mobile Menu Trigger (visible <= 767px) */}
                        {!isInitializing && (
                            <motion.button
                                type="button"
                                className={`${styles.mobileToggle} ${mobileMenuOpen ? styles.mobileToggleOpen : ''}`}
                                aria-expanded={mobileMenuOpen}
                                aria-controls="mobile-primary-nav"
                                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                                onClick={() =>
                                    setMenuOpenPath((prev) => (prev === location.pathname ? null : location.pathname))
                                }
                                whileTap={reduced ? undefined : { scale: 0.92 }}
                            >
                                <span
                                    className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.lineTopOpen : ''}`}
                                />
                                <span
                                    className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.lineBottomOpen : ''}`}
                                />
                            </motion.button>
                        )}
                    </div>
                </motion.nav>

                {/* Mobile Dropdown Menu */}
                <AnimatePresence>
                    {mobileMenuOpen && (
                        <motion.div
                            id="mobile-primary-nav"
                            className={styles.mobileDrawer}
                            initial={reduced ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                            transition={
                                reduced ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }
                            }
                        >
                            {isAuthenticated ? (
                                <>
                                    <div className={styles.mobileLinksGrid}>
                                        {navItems.map((item, idx) => {
                                            const active = isRouteActive(item.to, item.prefix);
                                            return (
                                                <motion.div
                                                    key={item.to}
                                                    initial={reduced ? false : { opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{
                                                        duration: reduced ? 0 : 0.22,
                                                        delay: reduced ? 0 : Math.min(idx * 0.025, 0.16),
                                                        ease: EXPO_EASE,
                                                    }}
                                                >
                                                    <Link
                                                        to={item.to}
                                                        className={`${styles.mobileNavLink} ${active ? styles.mobileNavLinkActive : ''}`}
                                                        aria-current={active ? 'page' : undefined}
                                                    >
                                                        <span className={styles.mobileLinkLeft}>
                                                            <span
                                                                className={`${styles.mobileIconBadge} ${active ? styles.mobileIconBadgeActive : ''}`}
                                                                aria-hidden="true"
                                                            >
                                                                {renderMobileIcon(item.prefix)}
                                                            </span>
                                                            <span>{item.label}</span>
                                                        </span>
                                                        <span className={styles.mobileLinkRight}>
                                                            {item.badge !== undefined && item.badge > 0 && (
                                                                <span className={styles.unreadBadge}>
                                                                    {item.badge > 99 ? '99+' : item.badge}
                                                                </span>
                                                            )}
                                                            <svg
                                                                width="15"
                                                                height="15"
                                                                viewBox="0 0 24 24"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                className={styles.mobileChevron}
                                                                aria-hidden="true"
                                                            >
                                                                <polyline points="9 18 15 12 9 6" />
                                                            </svg>
                                                        </span>
                                                    </Link>
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                    <div className={styles.mobileDrawerFooter}>
                                        <motion.button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpenPath(null);
                                                setIsLogoutConfirmOpen(true);
                                            }}
                                            className={styles.mobileLogoutBtn}
                                            disabled={isLoading}
                                            whileTap={reduced ? undefined : { scale: 0.98 }}
                                        >
                                            <svg
                                                width="16"
                                                height="16"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                aria-hidden="true"
                                            >
                                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                                <polyline points="16 17 21 12 16 7" />
                                                <line x1="21" y1="12" x2="9" y2="12" />
                                            </svg>
                                            <span>{isLoading ? 'Logging out...' : 'Log Out'}</span>
                                        </motion.button>
                                    </div>
                                </>
                            ) : (
                                <div className={styles.mobileLinksGrid}>
                                    <Link
                                        to={APP_ROUTES.SUPPORT.APPEAL}
                                        className={`${styles.mobileNavLink} ${isSupportActive ? styles.mobileNavLinkActive : ''}`}
                                        aria-current={isSupportActive ? 'page' : undefined}
                                    >
                                        <span className={styles.mobileLinkLeft}>
                                            <span
                                                className={`${styles.mobileIconBadge} ${isSupportActive ? styles.mobileIconBadgeActive : ''}`}
                                                aria-hidden="true"
                                            >
                                                {renderMobileIcon('/support')}
                                            </span>
                                            <span>Support</span>
                                        </span>
                                        <svg
                                            width="15"
                                            height="15"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className={styles.mobileChevron}
                                            aria-hidden="true"
                                        >
                                            <polyline points="9 18 15 12 9 6" />
                                        </svg>
                                    </Link>
                                    <Link
                                        to={APP_ROUTES.PUBLIC.LOGIN}
                                        className={`${styles.mobileNavLink} ${isLoginActive ? styles.mobileNavLinkActive : ''}`}
                                        aria-current={isLoginActive ? 'page' : undefined}
                                    >
                                        <span className={styles.mobileLinkLeft}>
                                            <span
                                                className={`${styles.mobileIconBadge} ${isLoginActive ? styles.mobileIconBadgeActive : ''}`}
                                                aria-hidden="true"
                                            >
                                                {renderMobileIcon('/profile')}
                                            </span>
                                            <span>Login</span>
                                        </span>
                                        <svg
                                            width="15"
                                            height="15"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className={styles.mobileChevron}
                                            aria-hidden="true"
                                        >
                                            <polyline points="9 18 15 12 9 6" />
                                        </svg>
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

            <ConfirmModal
                isOpen={isLogoutConfirmOpen}
                onClose={() => setIsLogoutConfirmOpen(false)}
                onConfirm={handleLogout}
                isConfirming={isLoading}
                tone="danger"
                icon={
                    <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                }
                title="Log out of your account?"
                description="You will need to sign in again to access your matches, messages, and profile."
                cancelLabel="Stay Signed In"
                confirmLabel="Log Out"
                loadingLabel="Logging out..."
            />
        </>
    );
};
