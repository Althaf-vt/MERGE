import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { logout } from '../../auth/slices/auth.slice';
import { authApi, useLogoutUserMutation } from '../../auth/api/auth.api';
import { useGetProfileQuery } from '../api/profile.api';
import styles from './profile.layout.module.css';

interface SidebarItem {
    to: string;
    label: string;
    icon: React.ReactNode;
    matchPrefix?: string;
}

interface SidebarGroup {
    id: string;
    label: string;
    items: SidebarItem[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
    {
        id: 'profile',
        label: 'Profile',
        items: [
            {
                to: '/profile/edit',
                label: 'Edit Profile',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                ),
            },
            {
                to: '/profile/photos',
                label: 'Photos',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                    </svg>
                ),
            },
        ],
    },
    {
        id: 'matching',
        label: 'Matching',
        items: [
            {
                to: '/profile/preferences',
                label: 'Preferences',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <line x1="4" y1="21" x2="4" y2="14" />
                        <line x1="4" y1="10" x2="4" y2="3" />
                        <line x1="12" y1="21" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12" y2="3" />
                        <line x1="20" y1="21" x2="20" y2="16" />
                        <line x1="20" y1="12" x2="20" y2="3" />
                        <line x1="1" y1="14" x2="7" y2="14" />
                        <line x1="9" y1="8" x2="15" y2="8" />
                        <line x1="17" y1="16" x2="23" y2="16" />
                    </svg>
                ),
            },
        ],
    },
    {
        id: 'health',
        label: 'Health & Verification',
        items: [
            {
                to: '/profile/medical',
                label: 'Medical Records',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <polyline points="9 12 11 14 15 10" />
                    </svg>
                ),
            },
        ],
    },
    {
        id: 'insights',
        label: 'Insights',
        items: [
            {
                to: '/profile/activity',
                label: 'Activity',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                        <polyline points="16 7 22 7 22 13" />
                    </svg>
                ),
            },
            {
                to: '/profile/insights',
                label: 'Profile Insights',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect width="18" height="18" x="3" y="3" rx="4" />
                        <path d="M7 16v-4" />
                        <path d="M12 16V8" />
                        <path d="M17 16v-6" />
                    </svg>
                ),
            },
            {
                to: '/profile/analytics',
                label: 'Advanced Analytics',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M3 14l5-5 4 4 6-6" />
                        <circle cx="17" cy="17" r="4" />
                        <line x1="19.8" y1="19.8" x2="22" y2="22" />
                    </svg>
                ),
            },
        ],
    },
    {
        id: 'privacy',
        label: 'Privacy & Safety',
        items: [
            {
                to: '/profile/privacy',
                label: 'Privacy',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                ),
            },
            {
                to: '/profile/security',
                label: 'Security',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                ),
            },
            {
                to: '/profile/blocked',
                label: 'Blocked Users',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                    </svg>
                ),
            },
        ],
    },
    {
        id: 'billing',
        label: 'Billing',
        items: [
            {
                to: '/profile/billing',
                label: 'Subscription & Credits',
                matchPrefix: '/profile/billing',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                        <line x1="1" y1="10" x2="23" y2="10" />
                    </svg>
                ),
            },
        ],
    },
    {
        id: 'support',
        label: 'Support',
        items: [
            {
                to: APP_ROUTES.SUPPORT.CENTER,
                label: 'Help & Support',
                icon: (
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                ),
            },
        ],
    },
];

export const ProfileLayout: React.FC = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const shouldReduceMotion = useReducedMotion();
    const { user } = useAppSelector((state) => state.auth);
    const [logoutUser, { isLoading: isLoggingOut }] = useLogoutUserMutation();
    const [hoveredPath, setHoveredPath] = useState<string | null>(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    const { data: profileResponse } = useGetProfileQuery();
    const liveProfile = profileResponse?.data?.profile || user?.profile;
    const photos = profileResponse?.data?.photos || [];

    const [imageError, setImageError] = useState(false);

    const primaryPhoto = photos.find((p) => p.isPrimary && p.status === 'APPROVED');
    const [prevPrimaryPhotoUrl, setPrevPrimaryPhotoUrl] = useState(primaryPhoto?.url);

    if (primaryPhoto?.url !== prevPrimaryPhotoUrl) {
        setPrevPrimaryPhotoUrl(primaryPhoto?.url);
        setImageError(false);
    }

    useEffect(() => {
        if (!isDrawerOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsDrawerOpen(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isDrawerOpen]);

    const handleLogout = async () => {
        setIsDrawerOpen(false);
        try {
            await logoutUser().unwrap();
        } catch {
            // Proceed with local cleanup even if backend session is already expired
        } finally {
            setIsLogoutModalOpen(false);
            dispatch(logout());
            dispatch(authApi.util.resetApiState());
            navigate('/login', { replace: true });
        }
    };

    const requestLogout = () => {
        setIsDrawerOpen(false);
        setIsLogoutModalOpen(true);
    };

    const displayName: string = liveProfile?.displayName || 'User';
    const fallbackInitial = displayName.trim().charAt(0).toUpperCase() || 'U';

    const locationDisplay = liveProfile?.city
        ? `${liveProfile.city}${liveProfile.state ? `, ${liveProfile.state}` : ''}`
        : 'Location hidden';

    const activeNavItem =
        SIDEBAR_GROUPS.flatMap((g) => g.items).find((item) =>
            item.matchPrefix ? location.pathname.startsWith(item.matchPrefix) : location.pathname === item.to,
        ) || SIDEBAR_GROUPS[0].items[0];

    const renderAvatar = (className: string, initialClassName: string) => (
        <div className={className}>
            {primaryPhoto?.url && !imageError ? (
                <img
                    src={primaryPhoto.url}
                    alt={displayName}
                    className={styles.avatarImg}
                    onError={() => setImageError(true)}
                />
            ) : (
                <span className={initialClassName}>{fallbackInitial}</span>
            )}
        </div>
    );

    const renderNavGroups = (isDrawer: boolean) =>
        SIDEBAR_GROUPS.map((group) => (
            <div key={group.id} className={styles.navGroup}>
                <span className={styles.groupLabel}>{group.label}</span>
                {group.items.map((item) => {
                    const isActive = item.matchPrefix
                        ? location.pathname.startsWith(item.matchPrefix)
                        : location.pathname === item.to;
                    const isHovered = !isDrawer && hoveredPath === item.to;

                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                            onMouseEnter={isDrawer ? undefined : () => setHoveredPath(item.to)}
                            onClick={isDrawer ? () => setIsDrawerOpen(false) : undefined}
                        >
                            {isHovered && !isActive && !shouldReduceMotion && (
                                <motion.span
                                    layoutId="account-sidebar-hover-pill"
                                    className={styles.hoverPill}
                                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                    aria-hidden="true"
                                />
                            )}
                            {isActive && !isDrawer && !shouldReduceMotion && (
                                <motion.span
                                    layoutId="account-sidebar-active-pill"
                                    className={styles.activePill}
                                    transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                    aria-hidden="true"
                                />
                            )}
                            <span className={styles.navIcon} aria-hidden="true">
                                {item.icon}
                            </span>
                            <span className={styles.navLabel}>{item.label}</span>
                        </NavLink>
                    );
                })}
            </div>
        ));

    return (
        <div className={styles.layoutContainer}>
            {/* Desktop Sticky Sidebar */}
            <motion.aside
                className={styles.sidebar}
                initial={shouldReduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.36, ease: EXPO_EASE }}
            >
                <div className={styles.userInfo}>
                    {renderAvatar(styles.avatar, styles.avatarInitial)}
                    <h3 className={styles.userName}>{displayName}</h3>
                    <p className={styles.userLocation}>{locationDisplay}</p>
                </div>

                <nav
                    className={styles.navigation}
                    aria-label="Account navigation"
                    onMouseLeave={() => setHoveredPath(null)}
                >
                    {renderNavGroups(false)}
                </nav>

                <div className={styles.logoutWrapper}>
                    <motion.button
                        type="button"
                        className={styles.logoutBtn}
                        onClick={requestLogout}
                        whileHover={shouldReduceMotion ? undefined : { x: 2 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    >
                        <svg
                            width="17"
                            height="17"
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
                        <span>Logout</span>
                    </motion.button>
                </div>
            </motion.aside>

            {/* Mobile & Tablet Drawer Trigger Bar */}
            <div className={styles.mobileTriggerBar}>
                <div className={styles.mobileCurrentInfo}>
                    {renderAvatar(styles.mobileAvatar, styles.mobileAvatarInitial)}
                    <div className={styles.mobileCurrentText}>
                        <span className={styles.mobileUserName}>{displayName}</span>
                        <span className={styles.mobileActiveSection}>{activeNavItem.label}</span>
                    </div>
                </div>

                <motion.button
                    type="button"
                    className={styles.mobileMenuBtn}
                    onClick={() => setIsDrawerOpen(true)}
                    aria-label="Open account menu"
                    aria-expanded={isDrawerOpen}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                >
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <line x1="9" y1="3" x2="9" y2="21" />
                    </svg>
                    <span>Menu</span>
                </motion.button>
            </div>

            {/* Mobile & Tablet Slide-In Account Drawer */}
            <AnimatePresence>
                {isDrawerOpen && (
                    <div className={styles.drawerOverlay} role="dialog" aria-modal="true" aria-label="Account menu">
                        <motion.div
                            className={styles.drawerBackdrop}
                            onClick={() => setIsDrawerOpen(false)}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                        />

                        <motion.aside
                            className={styles.drawerPanel}
                            initial={shouldReduceMotion ? { opacity: 1 } : { x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
                            transition={
                                shouldReduceMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }
                            }
                        >
                            <div className={styles.drawerHeader}>
                                <div className={styles.drawerUser}>
                                    {renderAvatar(styles.drawerAvatar, styles.drawerAvatarInitial)}
                                    <div className={styles.drawerUserText}>
                                        <h3 className={styles.drawerUserName}>{displayName}</h3>
                                        <p className={styles.drawerUserLocation}>{locationDisplay}</p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className={styles.drawerCloseBtn}
                                    onClick={() => setIsDrawerOpen(false)}
                                    aria-label="Close account menu"
                                >
                                    <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <line x1="18" y1="6" x2="6" y2="18" />
                                        <line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            </div>

                            <nav className={styles.drawerNavigation} aria-label="Account sections">
                                {renderNavGroups(true)}
                            </nav>

                            <div className={styles.drawerFooter}>
                                <button type="button" className={styles.logoutBtn} onClick={requestLogout}>
                                    <svg
                                        width="17"
                                        height="17"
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
                                    <span>Logout</span>
                                </button>
                            </div>
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>

            <main className={styles.contentArea}>
                <div className={styles.contentWrapper}>
                    <Outlet />
                </div>
            </main>

            <ConfirmModal
                isOpen={isLogoutModalOpen}
                title="Log out?"
                description="You will need to sign in again to access your account."
                tone="danger"
                cancelLabel="Cancel"
                confirmLabel="Log Out"
                loadingLabel="Logging out..."
                isConfirming={isLoggingOut}
                onConfirm={handleLogout}
                onClose={() => setIsLogoutModalOpen(false)}
                icon={
                    <svg
                        width="24"
                        height="24"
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
            />
        </div>
    );
};
