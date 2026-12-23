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

interface AuthenticatedKnowledgeChatPanelProps {
    readonly authSessionKey: string;
}

const AuthenticatedKnowledgeChatPanel: React.FC<AuthenticatedKnowledgeChatPanelProps> = ({ authSessionKey }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
    const [widgetInstanceKey, setWidgetInstanceKey] = useState(0);
    const [loadedMessages, setLoadedMessages] = useState<readonly KnowledgeChatThreadMessageDto[] | undefined>(
        undefined,
    );
    const [threadLoadError, setThreadLoadError] = useState<string | null>(null);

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
            title="MERGE Assistant"
            variant="member"
            isOpen={isOpen}
            isSidebarOpen={isSidebarOpen}
            onOpen={() => setIsOpen(true)}
            onClose={() => {
                setIsSidebarOpen(false);
                setIsOpen(false);
            }}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            onCloseSidebar={() => setIsSidebarOpen(false)}
            sidebar={
                <KnowledgeChatSidebar
                    title="MERGE Assistant"
                    threads={threads}
                    activeThreadId={activeThreadId}
                    isLoading={isThreadsFetching}
                    variant="member"
                    onCloseSidebar={() => setIsSidebarOpen(false)}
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
                subtitle="Ask about billing, appeals, verification, or published member guides."
                placeholder="Ask anything..."
                variant="member"
                fillHeight
                hideHeader
                activeThreadId={activeThreadId}
                initialMessages={loadedMessages}
                isThreadLoading={isThreadLoading}
                threadLoadError={threadLoadError}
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
