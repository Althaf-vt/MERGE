import React, { useEffect, useRef, useState } from 'react';
import styles from './KnowledgeChatFloatingShell.module.css';

interface KnowledgeChatFloatingShellProps {
    readonly title: string;
    readonly launcherLabel?: string;
    readonly isOpen: boolean;
    readonly onOpen: () => void;
    readonly onClose: () => void;
    readonly sidebar: React.ReactNode;
    readonly children: React.ReactNode;
}

interface WindowBounds {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

const DEFAULT_WIDTH = 720;
const DEFAULT_HEIGHT = 560;
const MIN_WIDTH = 440;
const MIN_HEIGHT = 400;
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
    launcherLabel = 'Ask MERGE',
    isOpen,
    onOpen,
    onClose,
    sidebar,
    children,
}) => {
    const [bounds, setBounds] = useState<WindowBounds>(() => getInitialBounds());
    const [isMobile, setIsMobile] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT : false,
    );
    const [isInteracting, setIsInteracting] = useState(false);
    const interactionRef = useRef<{
        mode: 'drag' | 'resize';
        startX: number;
        startY: number;
        origin: WindowBounds;
    } | null>(null);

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
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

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

    if (!isOpen) {
        return (
            <button type="button" className={styles.launcherBtn} onClick={onOpen} aria-label={title}>
                <span className={styles.launcherDot} aria-hidden="true" />
                <span>{launcherLabel}</span>
            </button>
        );
    }

    const desktopStyle: React.CSSProperties | undefined = isMobile
        ? undefined
        : {
              left: `${bounds.x}px`,
              top: `${bounds.y}px`,
              width: `${bounds.width}px`,
              height: `${bounds.height}px`,
          };

    return (
        <div
            className={[styles.shell, isMobile ? styles.mobileShell : ''].filter(Boolean).join(' ')}
            style={desktopStyle}
            role="dialog"
            aria-modal={isMobile}
            aria-label={title}
        >
            <div
                className={styles.titleBar}
                onPointerDown={(e) => {
                    if ((e.target as HTMLElement).closest('button')) return;
                    startInteraction('drag', e);
                }}
            >
                <span className={styles.titleText}>{title}</span>
                <button
                    type="button"
                    className={styles.closeBtn}
                    onClick={onClose}
                    aria-label="Close knowledge assistant"
                >
                    &times;
                </button>
            </div>

            <div className={styles.body}>
                {sidebar}
                <div className={styles.main}>{children}</div>
            </div>

            {!isMobile && (
                <div
                    className={styles.resizeHandle}
                    role="separator"
                    aria-label="Resize assistant window"
                    onPointerDown={(e) => startInteraction('resize', e)}
                />
            )}
        </div>
    );
};
