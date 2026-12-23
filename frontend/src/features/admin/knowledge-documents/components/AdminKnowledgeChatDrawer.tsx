import React, { useState } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { KnowledgeChatFloatingShell } from '../../../../shared/components/knowledge-chat/KnowledgeChatFloatingShell';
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

interface AdminKnowledgeChatDrawerProps {
    readonly isOpen: boolean;
    readonly onOpen?: () => void;
    readonly onClose: () => void;
}

interface AdminKnowledgeChatDrawerBodyProps {
    readonly authSessionKey: string | null;
    readonly isOpen: boolean;
    readonly onOpen?: () => void;
    readonly onClose: () => void;
}

const AdminKnowledgeChatDrawerBody: React.FC<AdminKnowledgeChatDrawerBodyProps> = ({
    authSessionKey,
    isOpen,
    onOpen,
    onClose,
}) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
    const [widgetInstanceKey, setWidgetInstanceKey] = useState(0);
    const [loadedMessages, setLoadedMessages] = useState<readonly KnowledgeChatThreadMessageDto[] | undefined>(
        undefined,
    );
    const [threadLoadError, setThreadLoadError] = useState<string | null>(null);

    const [askAdminQuestion] = useAskAdminKnowledgeQuestionMutation();
    const { data: threadsRes, isFetching: isThreadsFetching } = useGetAdminKnowledgeChatThreadsQuery(undefined, {
        skip: !authSessionKey || !isOpen,
    });
    const [fetchThreadDetail, { isFetching: isThreadLoading }] = useLazyGetAdminKnowledgeChatThreadByIdQuery();
    const [renameThread] = useRenameAdminKnowledgeChatThreadMutation();
    const [deleteThread] = useDeleteAdminKnowledgeChatThreadMutation();

    const threads = threadsRes?.data ?? [];

    const handleNewChat = () => {
        setActiveThreadId(null);
        setLoadedMessages(undefined);
        setThreadLoadError(null);
        setWidgetInstanceKey((prev) => prev + 1);
        setIsSidebarOpen(false);
    };

    const handleSelectThread = async (threadId: string) => {
        setActiveThreadId(threadId);
        setThreadLoadError(null);
        setIsSidebarOpen(false);
        try {
            const response = await fetchThreadDetail(threadId).unwrap();
            setLoadedMessages(response.data?.messages ?? []);
        } catch {
            setLoadedMessages([]);
            setThreadLoadError('Unable to load this conversation right now.');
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
        <KnowledgeChatFloatingShell
            title="Admin Assistant"
            showLauncher={Boolean(onOpen)}
            variant="admin"
            isOpen={isOpen}
            isSidebarOpen={isSidebarOpen}
            onOpen={onOpen}
            onClose={() => {
                setIsSidebarOpen(false);
                onClose();
            }}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            onCloseSidebar={() => setIsSidebarOpen(false)}
            sidebar={
                <KnowledgeChatSidebar
                    title="Admin Assistant"
                    threads={threads}
                    activeThreadId={activeThreadId}
                    isLoading={isThreadsFetching}
                    variant="admin"
                    onCloseSidebar={() => setIsSidebarOpen(false)}
                    onNewChat={handleNewChat}
                    onSelectThread={(threadId) => void handleSelectThread(threadId)}
                    onRenameThread={handleRenameThread}
                    onDeleteThread={handleDeleteThread}
                />
            }
        >
            <KnowledgeChatWidget
                key={`${authSessionKey ?? 'none'}:${widgetInstanceKey}`}
                title="Admin Knowledge Assistant"
                subtitle="Answers scoped to your active admin role and permissions."
                placeholder="Ask about SOPs, reports, or internal guides..."
                variant="admin"
                fillHeight
                hideHeader
                activeThreadId={activeThreadId}
                initialMessages={loadedMessages}
                isThreadLoading={isThreadLoading}
                threadLoadError={threadLoadError}
                onThreadIdChange={(threadId) => setActiveThreadId(threadId)}
                onAsk={(payload) => askAdminQuestion(payload)}
            />
        </KnowledgeChatFloatingShell>
    );
};

export const AdminKnowledgeChatDrawer: React.FC<AdminKnowledgeChatDrawerProps> = ({ isOpen, onOpen, onClose }) => {
    const admin = useAppSelector((state) => state.adminAuth.admin);
    const permissionKey = admin?.permissions?.join(',') ?? '';
    const authSessionKey = admin?.id ? `${admin.id}:${admin.role}:${permissionKey}` : null;

    return (
        <AdminKnowledgeChatDrawerBody
            key={authSessionKey ?? 'none'}
            authSessionKey={authSessionKey}
            isOpen={isOpen}
            onOpen={onOpen}
            onClose={onClose}
        />
    );
};
