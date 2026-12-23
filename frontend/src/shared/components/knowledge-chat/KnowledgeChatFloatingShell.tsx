import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FrostCloudMascot } from './FrostCloudMascot';
import styles from './KnowledgeChatFloatingShell.module.css';

interface KnowledgeChatFloatingShellProps {
    readonly title: string;
    readonly showLauncher?: boolean;
    readonly variant?: 'member' | 'admin';
    readonly isOpen: boolean;
    readonly isSidebarOpen: boolean;
    readonly onOpen?: () => void;
    readonly onClose: () => void;
    readonly onToggleSidebar: () => void;
    readonly onCloseSidebar: () => void;
    readonly sidebar: React.ReactNode;
    readonly children: React.ReactNode;
}

interface WindowBounds {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

const DEFAULT_WIDTH = 430;
const DEFAULT_HEIGHT = 580;
const MIN_WIDTH = 360;
const MIN_HEIGHT = 420;
const VIEWPORT_MARGIN = 16;
const MOBILE_BREAKPOINT = 768;

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

const getInitialBounds = (): WindowBounds => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const width = clamp(DEFAULT_WIDTH, MIN_WIDTH, Math.max(MIN_WIDTH, vw - VIEWPORT_MARGIN * 2));
    const height = clamp(DEFAULT_HEIGHT, MIN_HEIGHT, Math.max(MIN_HEIGHT, vh - VIEWPORT_MARGIN * 2));
    return {
        x: Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN),
        y: Math.max(VIEWPORT_MARGIN, vh - height - VIEWPORT_MARGIN),
        width,
        height,
    };
};

const clampBoundsToViewport = (bounds: WindowBounds): WindowBounds => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxWidth = Math.max(MIN_WIDTH, vw - VIEWPORT_MARGIN * 2);
    const maxHeight = Math.max(MIN_HEIGHT, vh - VIEWPORT_MARGIN * 2);
    const width = clamp(bounds.width, MIN_WIDTH, maxWidth);
    const height = clamp(bounds.height, MIN_HEIGHT, maxHeight);
    const x = clamp(bounds.x, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN));
    const y = clamp(bounds.y, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vh - height - VIEWPORT_MARGIN));
    return { x, y, width, height };
};

export const KnowledgeChatFloatingShell: React.FC<KnowledgeChatFloatingShellProps> = ({
    title,
    showLauncher = true,
    variant = 'member',
    isOpen,
    isSidebarOpen,
    onOpen,
    onClose,
    onToggleSidebar,
    onCloseSidebar,
    sidebar,
    children,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const [bounds, setBounds] = useState<WindowBounds>(() => getInitialBounds());
    const [isMobile, setIsMobile] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT : false,
    );
    const [isInteracting, setIsInteracting] = useState(false);
    const shellRef = useRef<HTMLDivElement | null>(null);
    const launcherRef = useRef<HTMLButtonElement | null>(null);
    const wasOpenRef = useRef(false);
    const interactionRef = useRef<{
        mode: 'drag' | 'resize';
        startX: number;
        startY: number;
        origin: WindowBounds;
    } | null>(null);

    useEffect(() => {
        if (isOpen && !wasOpenRef.current) {
            shellRef.current?.focus();
        } else if (!isOpen && wasOpenRef.current) {
            launcherRef.current?.focus();
        }
        wasOpenRef.current = isOpen;
    }, [isOpen]);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
            setBounds((prev) => clampBoundsToViewport(prev));
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            const activeInShell = shellRef.current?.contains(document.activeElement) ?? false;
            if (!isMobile && !activeInShell) return;
            if (isSidebarOpen) {
                onCloseSidebar();
                return;
            }
            onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isMobile, isSidebarOpen, onClose, onCloseSidebar]);

    useEffect(() => {
        if (!isInteracting) return;

        const handlePointerMove = (event: PointerEvent) => {
            const active = interactionRef.current;
            if (!active) return;

            const dx = event.clientX - active.startX;
            const dy = event.clientY - active.startY;
            const vw = window.innerWidth;
            const vh = window.innerHeight;

            if (active.mode === 'drag') {
                const nextX = clamp(
                    active.origin.x + dx,
                    VIEWPORT_MARGIN,
                    Math.max(VIEWPORT_MARGIN, vw - active.origin.width - VIEWPORT_MARGIN),
                );
                const nextY = clamp(
                    active.origin.y + dy,
                    VIEWPORT_MARGIN,
                    Math.max(VIEWPORT_MARGIN, vh - active.origin.height - VIEWPORT_MARGIN),
                );
                setBounds({ ...active.origin, x: nextX, y: nextY });
                return;
            }

            const maxWidth = Math.max(MIN_WIDTH, vw - active.origin.x - VIEWPORT_MARGIN);
            const maxHeight = Math.max(MIN_HEIGHT, vh - active.origin.y - VIEWPORT_MARGIN);
            setBounds({
                ...active.origin,
                width: clamp(active.origin.width + dx, MIN_WIDTH, maxWidth),
                height: clamp(active.origin.height + dy, MIN_HEIGHT, maxHeight),
            });
        };

        const handlePointerUp = () => {
            interactionRef.current = null;
            setIsInteracting(false);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
        };
    }, [isInteracting]);

    const startInteraction = (mode: 'drag' | 'resize', event: React.PointerEvent) => {
        if (isMobile) return;
        event.preventDefault();
        interactionRef.current = {
            mode,
            startX: event.clientX,
            startY: event.clientY,
            origin: bounds,
        };
        setIsInteracting(true);
    };

    const handleResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const step = 20;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let dx = 0;
        let dy = 0;
        if (event.key === 'ArrowRight') dx = step;
        else if (event.key === 'ArrowLeft') dx = -step;
        else if (event.key === 'ArrowDown') dy = step;
        else if (event.key === 'ArrowUp') dy = -step;
        else return;

        event.preventDefault();
        setBounds((prev) => ({
            ...prev,
            width: clamp(prev.width + dx, MIN_WIDTH, Math.max(MIN_WIDTH, vw - prev.x - VIEWPORT_MARGIN)),
            height: clamp(prev.height + dy, MIN_HEIGHT, Math.max(MIN_HEIGHT, vh - prev.y - VIEWPORT_MARGIN)),
        }));
    };

    const desktopStyle: React.CSSProperties | undefined = isMobile
        ? undefined
        : {
              left: `${bounds.x}px`,
              top: `${bounds.y}px`,
              width: `${bounds.width}px`,
              height: `${bounds.height}px`,
          };

    const shellClass = [
        styles.shell,
        variant === 'admin' ? styles.adminVariant : '',
        isMobile ? styles.mobileShell : '',
    ]
        .filter(Boolean)
        .join(' ');

    const shellTransition = shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const };
    const sidebarTransition = shouldReduceMotion
        ? { duration: 0 }
        : { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const };

    return (
        <>
            <AnimatePresence>
                {!isOpen && showLauncher && onOpen && (
                    <motion.button
                        key="kb-launcher"
                        ref={launcherRef}
                        type="button"
                        className={[styles.launcherBtn, variant === 'admin' ? styles.adminLauncher : '']
                            .filter(Boolean)
                            .join(' ')}
                        onClick={onOpen}
                        aria-label={title}
                        title={title}
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.82 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.82 }}
                        transition={shellTransition}
                    >
                        <FrostCloudMascot variant={variant} label={title} />
                    </motion.button>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        key="kb-shell"
                        ref={shellRef}
                        tabIndex={-1}
                        className={shellClass}
                        style={{
                            ...desktopStyle,
                            transformOrigin: isMobile ? 'bottom center' : 'bottom right',
                        }}
                        role="dialog"
                        aria-modal={isMobile}
                        aria-label={title}
                        initial={
                            shouldReduceMotion
                                ? false
                                : isMobile
                                  ? { opacity: 0, y: 24 }
                                  : { opacity: 0, scale: 0.92, y: 16 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={
                            shouldReduceMotion
                                ? { opacity: 0 }
                                : isMobile
                                  ? { opacity: 0, y: 24 }
                                  : { opacity: 0, scale: 0.92, y: 16 }
                        }
                        transition={shellTransition}
                    >
                        <div
                            className={styles.titleBar}
                            onPointerDown={(e) => {
                                if ((e.target as HTMLElement).closest('button')) return;
                                startInteraction('drag', e);
                            }}
                        >
                            <div className={styles.leftActions}>
                                <button
                                    type="button"
                                    className={styles.iconBtn}
                                    onClick={onToggleSidebar}
                                    aria-label="Toggle recent chats"
                                    aria-expanded={isSidebarOpen}
                                    title="Recents"
                                >
                                    <svg
                                        aria-hidden="true"
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <rect x="3" y="4" width="18" height="16" rx="2" />
                                        <line x1="9" y1="4" x2="9" y2="20" />
                                    </svg>
                                </button>
                                <span className={styles.titleText}>{title}</span>
                            </div>
                            <button
                                type="button"
                                className={styles.iconBtn}
                                onClick={onClose}
                                aria-label="Close knowledge assistant"
                                title="Close"
                            >
                                <svg
                                    aria-hidden="true"
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>

                        <div className={styles.body}>
                            <div className={styles.main}>{children}</div>
                        </div>

                        <AnimatePresence>
                            {isSidebarOpen && (
                                <>
                                    <motion.div
                                        key="kb-sidebar-backdrop"
                                        className={styles.sidebarBackdrop}
                                        onClick={onCloseSidebar}
                                        aria-hidden="true"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={sidebarTransition}
                                    />
                                    <motion.div
                                        key="kb-sidebar-drawer"
                                        className={styles.sidebarOverlay}
                                        initial={shouldReduceMotion ? false : { x: '-100%' }}
                                        animate={{ x: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
                                        transition={sidebarTransition}
                                    >
                                        {sidebar}
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>

                        {!isMobile && (
                            <div
                                className={styles.resizeHandle}
                                role="separator"
                                tabIndex={0}
                                aria-label="Resize assistant window"
                                onKeyDown={handleResizeKeyDown}
                                onPointerDown={(e) => startInteraction('resize', e)}
                            />
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};
