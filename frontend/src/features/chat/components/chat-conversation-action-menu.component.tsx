import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import {
    BellIcon,
    BellOffIcon,
    EyeIcon,
    EyeOffIcon,
    FlagIcon,
    ShieldBanIcon,
    ShieldCheckIcon,
} from './chat-icons.component';
import styles from './chat-conversation-action-menu.module.css';

export type ChatActionMenuAnchorRect = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>;

export interface ChatConversationActionMenuProps {
    isOpen: boolean;
    anchorRect: ChatActionMenuAnchorRect | null;
    isMuted: boolean;
    isHidden: boolean;
    isBlocked: boolean;
    disabled?: boolean;
    onClose: () => void;
    onToggleMute: () => void;
    onToggleHide: () => void;
    onToggleBlock: () => void;
    onReport?: () => void;
}

const MENU_WIDTH_PX = 196;
const MENU_HEIGHT_ESTIMATE_PX = 196;
const VIEWPORT_MARGIN_PX = 8;

const computeMenuPosition = (anchorRect: ChatActionMenuAnchorRect) => {
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 768;

    const rawLeft = anchorRect.right - MENU_WIDTH_PX;
    const left = Math.min(Math.max(VIEWPORT_MARGIN_PX, rawLeft), viewportWidth - MENU_WIDTH_PX - VIEWPORT_MARGIN_PX);

    const spaceBelow = viewportHeight - anchorRect.bottom - VIEWPORT_MARGIN_PX;
    const openAbove = spaceBelow < MENU_HEIGHT_ESTIMATE_PX && anchorRect.top > MENU_HEIGHT_ESTIMATE_PX;
    const top = openAbove
        ? Math.max(VIEWPORT_MARGIN_PX, anchorRect.top - MENU_HEIGHT_ESTIMATE_PX - 6)
        : Math.min(anchorRect.bottom + 6, viewportHeight - MENU_HEIGHT_ESTIMATE_PX - VIEWPORT_MARGIN_PX);

    return { top, left };
};

export const ChatConversationActionMenu = ({
    isOpen,
    anchorRect,
    isMuted,
    isHidden,
    isBlocked,
    disabled = false,
    onClose,
    onToggleMute,
    onToggleHide,
    onToggleBlock,
    onReport,
}: ChatConversationActionMenuProps) => {
    const menuRef = useRef<HTMLDivElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        const handlePointerDown = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        const handleViewportChange = () => {
            onClose();
        };

        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handlePointerDown);
        window.addEventListener('resize', handleViewportChange);
        window.addEventListener('scroll', handleViewportChange, true);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handlePointerDown);
            window.removeEventListener('resize', handleViewportChange);
            window.removeEventListener('scroll', handleViewportChange, true);
        };
    }, [isOpen, onClose]);

    if (typeof document === 'undefined') {
        return null;
    }

    const { top, left } = anchorRect ? computeMenuPosition(anchorRect) : { top: 0, left: 0 };

    const handleSelect = (action: () => void) => {
        onClose();
        action();
    };

    return createPortal(
        <AnimatePresence>
            {isOpen && anchorRect && (
                <motion.div
                    ref={menuRef}
                    className={styles.menu}
                    style={{ top, left }}
                    role="menu"
                    aria-label="Conversation actions"
                    onClick={(event) => event.stopPropagation()}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                >
                    <button
                        type="button"
                        role="menuitem"
                        className={styles.menuItem}
                        disabled={disabled}
                        onClick={() => handleSelect(onToggleMute)}
                    >
                        {isMuted ? <BellIcon size={16} /> : <BellOffIcon size={16} />}
                        <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        className={styles.menuItem}
                        disabled={disabled}
                        onClick={() => handleSelect(onToggleHide)}
                    >
                        {isHidden ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
                        <span>{isHidden ? 'Unhide' : 'Hide'}</span>
                    </button>

                    {onReport && (
                        <button
                            type="button"
                            role="menuitem"
                            className={styles.menuItem}
                            disabled={disabled}
                            onClick={() => handleSelect(onReport)}
                        >
                            <FlagIcon size={16} />
                            <span>Report</span>
                        </button>
                    )}

                    <div className={styles.divider} role="separator" />

                    <button
                        type="button"
                        role="menuitem"
                        className={`${styles.menuItem} ${isBlocked ? styles.unblockItem : styles.dangerItem}`}
                        disabled={disabled}
                        onClick={() => handleSelect(onToggleBlock)}
                    >
                        {isBlocked ? <ShieldCheckIcon size={16} /> : <ShieldBanIcon size={16} />}
                        <span>{isBlocked ? 'Unblock' : 'Block'}</span>
                    </button>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
};
