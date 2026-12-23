import React, { useState } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { KnowledgeChatFloatingShell } from '../../../shared/components/knowledge-chat/KnowledgeChatFloatingShell';
import { KnowledgeChatSidebar } from '../../../shared/components/knowledge-chat/KnowledgeChatSidebar';
import { KnowledgeChatWidget } from '../../../shared/components/knowledge-chat/KnowledgeChatWidget';
import type { KnowledgeChatThreadMessageDto } from '../../../shared/types/knowledge-chat.types';
import {
    useAskKnowledgeQuestionMutation,
    useDeleteKnowledgeChatThreadMutation,
    useGetKnowledgeChatThreadsQuery,
    useLazyGetKnowledgeChatThreadByIdQuery,
    useRenameKnowledgeChatThreadMutation,
} from '../api/knowledge-chat.api';

const MOBILE_BREAKPOINT = 768;

interface AuthenticatedKnowledgeChatPanelProps {
    readonly authSessionKey: string;
}

const AuthenticatedKnowledgeChatPanel: React.FC<AuthenticatedKnowledgeChatPanelProps> = ({ authSessionKey }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
    const [widgetInstanceKey, setWidgetInstanceKey] = useState(0);
    const [loadedMessages, setLoadedMessages] = useState<readonly KnowledgeChatThreadMessageDto[] | undefined>(
        undefined,
    );
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT : false,
    );

    const [askQuestion] = useAskKnowledgeQuestionMutation();
    const { data: threadsRes, isFetching: isThreadsFetching } = useGetKnowledgeChatThreadsQuery(undefined, {
        skip: !isOpen,
    });
    const [fetchThreadDetail, { isFetching: isThreadLoading }] = useLazyGetKnowledgeChatThreadByIdQuery();
    const [renameThread] = useRenameKnowledgeChatThreadMutation();
    const [deleteThread] = useDeleteKnowledgeChatThreadMutation();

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
        <KnowledgeChatFloatingShell
            title="MERGE Knowledge Assistant"
            launcherLabel="Ask MERGE"
            isOpen={isOpen}
            onOpen={() => setIsOpen(true)}
            onClose={() => setIsOpen(false)}
            sidebar={
                <KnowledgeChatSidebar
                    threads={threads}
                    activeThreadId={activeThreadId}
                    isCollapsed={isSidebarCollapsed}
                    isLoading={isThreadsFetching}
                    variant="member"
                    onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
                    onNewChat={handleNewChat}
                    onSelectThread={(threadId) => void handleSelectThread(threadId)}
                    onRenameThread={handleRenameThread}
                    onDeleteThread={handleDeleteThread}
                />
            }
        >
            <KnowledgeChatWidget
                key={`${authSessionKey}:${widgetInstanceKey}`}
                title="MERGE Knowledge Assistant"
                subtitle="Get instant answers from published MERGE member guides before opening a support ticket."
                placeholder="Ask about billing, appeals, verification, or support..."
                authSessionKey={authSessionKey}
                variant="member"
                fillHeight
                activeThreadId={activeThreadId}
                initialMessages={loadedMessages}
                isThreadLoading={isThreadLoading}
                onThreadIdChange={(threadId) => setActiveThreadId(threadId)}
                onAsk={(payload) => askQuestion(payload)}
            />
        </KnowledgeChatFloatingShell>
    );
};

export const KnowledgeChatPanel: React.FC = () => {
    const accessToken = useAppSelector((state) => state.auth.accessToken);
    const userId = useAppSelector((state) => state.auth.user?.id ?? null);
    const authSessionKey = accessToken && userId ? `${userId}:${accessToken.slice(-8)}` : null;

    if (!authSessionKey) {
        return null;
    }

    return <AuthenticatedKnowledgeChatPanel key={authSessionKey} authSessionKey={authSessionKey} />;
};
