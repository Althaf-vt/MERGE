import React, { useEffect, useState } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { KnowledgeChatSidebar } from '../../../../shared/components/knowledge-chat/KnowledgeChatSidebar';
import { KnowledgeChatWidget } from '../../../../shared/components/knowledge-chat/KnowledgeChatWidget';
import type { KnowledgeChatThreadMessageDto } from '../../../../shared/types/knowledge-chat.types';
import {
    useAskAdminKnowledgeQuestionMutation,
    useDeleteAdminKnowledgeChatThreadMutation,
    useGetAdminKnowledgeChatThreadsQuery,
    useLazyGetAdminKnowledgeChatThreadByIdQuery,
    useRenameAdminKnowledgeChatThreadMutation,
} from '../api/knowledge-documents.api';
import styles from './AdminKnowledgeChatDrawer.module.css';

interface AdminKnowledgeChatDrawerProps {
    readonly isOpen: boolean;
    readonly onClose: () => void;
}

interface AdminKnowledgeChatDrawerBodyProps {
    readonly authSessionKey: string | null;
    readonly isOpen: boolean;
    readonly onClose: () => void;
}

const MOBILE_BREAKPOINT = 768;

const AdminKnowledgeChatDrawerBody: React.FC<AdminKnowledgeChatDrawerBodyProps> = ({
    authSessionKey,
    isOpen,
    onClose,
}) => {
    const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
    const [widgetInstanceKey, setWidgetInstanceKey] = useState(0);
    const [loadedMessages, setLoadedMessages] = useState<readonly KnowledgeChatThreadMessageDto[] | undefined>(
        undefined,
    );
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT : false,
    );

    const [askAdminQuestion] = useAskAdminKnowledgeQuestionMutation();
    const { data: threadsRes, isFetching: isThreadsFetching } = useGetAdminKnowledgeChatThreadsQuery(undefined, {
        skip: !authSessionKey || !isOpen,
    });
    const [fetchThreadDetail, { isFetching: isThreadLoading }] = useLazyGetAdminKnowledgeChatThreadByIdQuery();
    const [renameThread] = useRenameAdminKnowledgeChatThreadMutation();
    const [deleteThread] = useDeleteAdminKnowledgeChatThreadMutation();

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const threads = threadsRes?.data ?? [];

    const handleNewChat = () => {
        setActiveThreadId(null);
        setLoadedMessages(undefined);
        setWidgetInstanceKey((prev) => prev + 1);
    };

    const handleSelectThread = async (threadId: string) => {
        setActiveThreadId(threadId);
        try {
            const response = await fetchThreadDetail(threadId).unwrap();
            setLoadedMessages(response.data?.messages ?? []);
        } catch {
            setLoadedMessages([]);
        }
        setWidgetInstanceKey((prev) => prev + 1);
    };

    const handleRenameThread = async (threadId: string, title: string) => {
        await renameThread({ threadId, title }).unwrap();
    };

    const handleDeleteThread = async (threadId: string) => {
        await deleteThread(threadId).unwrap();
        if (activeThreadId === threadId) {
            handleNewChat();
        }
    };

    return (
        <div
            className={styles.backdrop}
            role="dialog"
            aria-modal="true"
            aria-label="Admin knowledge assistant"
            onClick={onClose}
        >
            <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
                <div className={styles.topBar}>
                    <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close assistant">
                        Close
                    </button>
                </div>
                <div className={styles.workspace}>
                    <KnowledgeChatSidebar
                        threads={threads}
                        activeThreadId={activeThreadId}
                        isCollapsed={isSidebarCollapsed}
                        isLoading={isThreadsFetching}
                        variant="admin"
                        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
                        onNewChat={handleNewChat}
                        onSelectThread={(threadId) => void handleSelectThread(threadId)}
                        onRenameThread={handleRenameThread}
                        onDeleteThread={handleDeleteThread}
                    />
                    <div className={styles.chatArea}>
                        <KnowledgeChatWidget
                            key={`${authSessionKey ?? 'none'}:${widgetInstanceKey}`}
                            title="Admin Knowledge Assistant"
                            subtitle="Answers scoped to your active admin role and permissions."
                            placeholder="Ask about moderation SOPs, reports, or internal guides..."
                            authSessionKey={authSessionKey}
                            variant="admin"
                            fillHeight
                            activeThreadId={activeThreadId}
                            initialMessages={loadedMessages}
                            isThreadLoading={isThreadLoading}
                            onThreadIdChange={(threadId) => setActiveThreadId(threadId)}
                            onAsk={(payload) => askAdminQuestion(payload)}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export const AdminKnowledgeChatDrawer: React.FC<AdminKnowledgeChatDrawerProps> = ({ isOpen, onClose }) => {
    const admin = useAppSelector((state) => state.adminAuth.admin);
    const permissionKey = admin?.permissions?.join(',') ?? '';
    const authSessionKey = admin?.id ? `${admin.id}:${admin.role}:${permissionKey}` : null;

    return (
        <AdminKnowledgeChatDrawerBody
            key={authSessionKey ?? 'none'}
            authSessionKey={authSessionKey}
            isOpen={isOpen}
            onClose={onClose}
        />
    );
};
