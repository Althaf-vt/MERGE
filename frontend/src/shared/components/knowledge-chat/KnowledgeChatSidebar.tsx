import React, { useEffect, useRef, useState } from 'react';
import type { KnowledgeChatThreadSummaryDto } from '../../types/knowledge-chat.types';
import styles from './KnowledgeChatSidebar.module.css';

interface KnowledgeChatSidebarProps {
    readonly title?: string;
    readonly threads: readonly KnowledgeChatThreadSummaryDto[];
    readonly activeThreadId: string | null;
    readonly isLoading?: boolean;
    readonly variant: 'member' | 'admin';
    readonly onCloseSidebar?: () => void;
    readonly onNewChat: () => void;
    readonly onSelectThread: (threadId: string) => void;
    readonly onRenameThread: (threadId: string, title: string) => Promise<void> | void;
    readonly onDeleteThread: (threadId: string) => Promise<void> | void;
}

const MAX_THREAD_TITLE_LENGTH = 80;

export const KnowledgeChatSidebar: React.FC<KnowledgeChatSidebarProps> = ({
    title = 'MERGE Assistant',
    threads,
    activeThreadId,
    isLoading = false,
    variant,
    onCloseSidebar,
    onNewChat,
    onSelectThread,
    onRenameThread,
    onDeleteThread,
}) => {
    const [openMenuThreadId, setOpenMenuThreadId] = useState<string | null>(null);
    const [renamingThreadId, setRenamingThreadId] = useState<string | null>(null);
    const [renameDraft, setRenameDraft] = useState('');
    const [confirmDeleteThreadId, setConfirmDeleteThreadId] = useState<string | null>(null);
    const [isMutating, setIsMutating] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const sidebarRef = useRef<HTMLElement | null>(null);
    const renameInputRef = useRef<HTMLInputElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!openMenuThreadId) return;
        const handleOutsideClick = (event: MouseEvent) => {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
                setOpenMenuThreadId(null);
            }
        };
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpenMenuThreadId(null);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        window.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            window.removeEventListener('keydown', handleEscape);
        };
    }, [openMenuThreadId]);

    useEffect(() => {
        if (renamingThreadId) {
            renameInputRef.current?.focus();
            renameInputRef.current?.select();
        }
    }, [renamingThreadId]);

    useEffect(() => {
        if (!openMenuThreadId) return;
        const firstMenuItem = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
        firstMenuItem?.focus();
    }, [openMenuThreadId]);

    const startRename = (thread: KnowledgeChatThreadSummaryDto) => {
        setActionError(null);
        setOpenMenuThreadId(null);
        setConfirmDeleteThreadId(null);
        setRenamingThreadId(thread.id);
        setRenameDraft(thread.title);
    };

    const cancelRename = () => {
        setRenamingThreadId(null);
        setRenameDraft('');
    };

    const submitRename = async (threadId: string) => {
        const trimmed = renameDraft.trim();
        if (!trimmed || isMutating) {
            cancelRename();
            return;
        }
        setActionError(null);
        setIsMutating(true);
        try {
            await onRenameThread(threadId, trimmed);
            cancelRename();
        } catch {
            setActionError('Unable to rename chat right now.');
        } finally {
            setIsMutating(false);
        }
    };

    const startDeleteConfirm = (threadId: string) => {
        setActionError(null);
        setOpenMenuThreadId(null);
        setRenamingThreadId(null);
        setConfirmDeleteThreadId(threadId);
    };

    const submitDelete = async (threadId: string) => {
        if (isMutating) return;
        setActionError(null);
        setIsMutating(true);
        try {
            await onDeleteThread(threadId);
            setConfirmDeleteThreadId(null);
        } catch {
            setActionError('Unable to delete chat right now.');
        } finally {
            setIsMutating(false);
        }
    };

    const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
        if (items.length === 0) return;
        event.preventDefault();
        const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIndex = (currentIndex + delta + items.length) % items.length;
        items[nextIndex]?.focus();
    };

    const rootClass = [styles.sidebar, variant === 'admin' ? styles.adminVariant : ''].filter(Boolean).join(' ');

    return (
        <aside ref={sidebarRef} className={rootClass} aria-label="Chat history sidebar">
            <div className={styles.sidebarHeader}>
                <span className={styles.sidebarTitle}>{title}</span>
                {onCloseSidebar && (
                    <button
                        type="button"
                        className={styles.collapseIconBtn}
                        onClick={onCloseSidebar}
                        aria-label="Close recent chats"
                        title="Close sidebar"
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
                )}
            </div>

            <div className={styles.topActions}>
                <button type="button" className={styles.newChatBtn} onClick={onNewChat}>
                    <svg
                        aria-hidden="true"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
                    </svg>
                    <span>New chat</span>
                </button>
            </div>

            <div className={styles.divider} aria-hidden="true" />

            <div className={styles.sectionHeader}>Recents</div>

            {actionError && (
                <div className={styles.errorBanner} role="alert">
                    {actionError}
                </div>
            )}

            <div className={styles.list} role="list">
                {isLoading && threads.length === 0 ? (
                    <div className={styles.emptyState}>Loading recent chats&hellip;</div>
                ) : threads.length === 0 ? (
                    <div className={styles.emptyState}>No recent chats in the last 72 hours.</div>
                ) : (
                    threads.map((thread) => {
                        const isActive = thread.id === activeThreadId;
                        const isMenuOpen = openMenuThreadId === thread.id;
                        const isRenaming = renamingThreadId === thread.id;
                        const isConfirmingDelete = confirmDeleteThreadId === thread.id;

                        return (
                            <div
                                key={thread.id}
                                role="listitem"
                                className={[
                                    styles.item,
                                    isActive ? styles.activeItem : '',
                                    isMenuOpen ? styles.menuOpenItem : '',
                                ]
                                    .filter(Boolean)
                                    .join(' ')}
                            >
                                {isRenaming ? (
                                    <form
                                        className={styles.renameForm}
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            void submitRename(thread.id);
                                        }}
                                    >
                                        <input
                                            ref={renameInputRef}
                                            type="text"
                                            className={styles.renameInput}
                                            value={renameDraft}
                                            maxLength={MAX_THREAD_TITLE_LENGTH}
                                            aria-label="Rename chat title"
                                            disabled={isMutating}
                                            onChange={(e) => setRenameDraft(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Escape') {
                                                    e.stopPropagation();
                                                    cancelRename();
                                                }
                                            }}
                                        />
                                        <div className={styles.inlineActionRow}>
                                            <button type="submit" className={styles.confirmBtn} disabled={isMutating}>
                                                Save
                                            </button>
                                            <button
                                                type="button"
                                                className={styles.cancelBtn}
                                                disabled={isMutating}
                                                onClick={cancelRename}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                ) : isConfirmingDelete ? (
                                    <div className={styles.deleteConfirmBox}>
                                        <span className={styles.deletePrompt}>Delete this chat?</span>
                                        <div className={styles.inlineActionRow}>
                                            <button
                                                type="button"
                                                className={styles.dangerConfirmBtn}
                                                disabled={isMutating}
                                                onClick={() => void submitDelete(thread.id)}
                                            >
                                                Delete
                                            </button>
                                            <button
                                                type="button"
                                                className={styles.cancelBtn}
                                                disabled={isMutating}
                                                onClick={() => setConfirmDeleteThreadId(null)}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            className={styles.threadBtn}
                                            onClick={() => {
                                                setOpenMenuThreadId(null);
                                                onSelectThread(thread.id);
                                            }}
                                            title={thread.title}
                                        >
                                            <span className={styles.threadTitle}>{thread.title}</span>
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.moreBtn}
                                            aria-label={`Actions for ${thread.title}`}
                                            aria-haspopup="menu"
                                            aria-expanded={isMenuOpen}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenMenuThreadId((prev) => (prev === thread.id ? null : thread.id));
                                            }}
                                        >
                                            &hellip;
                                        </button>
                                        {isMenuOpen && (
                                            <div
                                                ref={menuRef}
                                                className={styles.menu}
                                                role="menu"
                                                onKeyDown={handleMenuKeyDown}
                                            >
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    className={styles.menuItem}
                                                    onClick={() => startRename(thread)}
                                                >
                                                    <svg
                                                        aria-hidden="true"
                                                        width="13"
                                                        height="13"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                    >
                                                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                                                    </svg>
                                                    <span>Rename</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    className={[styles.menuItem, styles.dangerMenuItem].join(' ')}
                                                    onClick={() => startDeleteConfirm(thread.id)}
                                                >
                                                    <svg
                                                        aria-hidden="true"
                                                        width="13"
                                                        height="13"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                    >
                                                        <path d="M3 6h18" />
                                                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                                    </svg>
                                                    <span>Delete</span>
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            <div className={styles.footer}>
                <span>Chats expire after 72h</span>
            </div>
        </aside>
    );
};
