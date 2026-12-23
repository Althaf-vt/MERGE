import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../constants/app-routes.constant';
import type { ApiResponse } from '../../types/api-response.types';
import type {
    AskKnowledgeQuestionPayload,
    KnowledgeAskResponseDto,
    KnowledgeChatHistoryTurn,
    KnowledgeChatThreadMessageDto,
    KnowledgeNavigationLinkDto,
    KnowledgeNavigationTarget,
} from '../../types/knowledge-chat.types';
import styles from './KnowledgeChatWidget.module.css';

interface ChatMessageItem {
    readonly id: string;
    readonly role: 'user' | 'assistant';
    readonly text: string;
    readonly navigation?: readonly KnowledgeNavigationLinkDto[];
    readonly isError?: boolean;
}

interface AbortableAskHandle {
    unwrap: () => Promise<ApiResponse<KnowledgeAskResponseDto>>;
    abort: () => void;
}

interface KnowledgeChatWidgetProps {
    readonly title: string;
    readonly subtitle: string;
    readonly placeholder: string;
    readonly authSessionKey: string | null;
    readonly variant: 'member' | 'admin';
    readonly fillHeight?: boolean;
    readonly activeThreadId?: string | null;
    readonly initialMessages?: readonly KnowledgeChatThreadMessageDto[];
    readonly isThreadLoading?: boolean;
    readonly onThreadIdChange?: (threadId: string) => void;
    readonly onAsk: (payload: AskKnowledgeQuestionPayload) => AbortableAskHandle;
}

const MAX_HISTORY_TURNS = 6;
const MAX_HISTORY_TEXT_CHARS = 500;

const ALLOWLISTED_ROUTES: Readonly<Record<KnowledgeNavigationTarget, string>> = {
    billing: APP_ROUTES.PROFILE.BILLING,
    support: APP_ROUTES.SUPPORT.CENTER,
    appeal: APP_ROUTES.SUPPORT.APPEAL,
    admin_reports: APP_ROUTES.ADMIN.REPORTS,
};

export const KnowledgeChatWidget: React.FC<KnowledgeChatWidgetProps> = ({
    title,
    subtitle,
    placeholder,
    variant,
    fillHeight = false,
    activeThreadId = null,
    initialMessages,
    isThreadLoading = false,
    onThreadIdChange,
    onAsk,
}) => {
    const navigate = useNavigate();
    const [messages, setMessages] = useState<readonly ChatMessageItem[]>(() =>
        (initialMessages ?? []).map((msg) => ({
            id: msg.messageId,
            role: msg.role,
            text: msg.content,
            navigation: msg.navigation,
        })),
    );
    const [question, setQuestion] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);
    const inFlightRef = useRef<AbortableAskHandle | null>(null);
    const threadRef = useRef<HTMLDivElement | null>(null);
    const messageSeqRef = useRef(0);

    useEffect(() => {
        return () => {
            inFlightRef.current?.abort();
        };
    }, []);

    useEffect(() => {
        const threadEl = threadRef.current;
        if (threadEl) {
            threadEl.scrollTop = threadEl.scrollHeight;
        }
    }, [messages, isSending]);

    const nextId = (): string => {
        messageSeqRef.current += 1;
        return `kb-msg-${messageSeqRef.current}`;
    };

    const submitQuestion = async (rawText: string, isRetry = false) => {
        const trimmed = rawText.trim();
        if (!trimmed || isSending) return;

        const baseMessages = isRetry
            ? messages.filter((msg, idx) => !(idx === messages.length - 1 && msg.isError))
            : messages;
        const historySource = isRetry ? baseMessages.slice(0, -1) : baseMessages;

        const history: readonly KnowledgeChatHistoryTurn[] = historySource
            .filter((msg) => !msg.isError)
            .slice(-MAX_HISTORY_TURNS)
            .map((msg) => ({
                role: msg.role,
                text: msg.text.slice(0, MAX_HISTORY_TEXT_CHARS),
            }));

        setLastFailedQuestion(null);
        setQuestion('');
        setMessages(isRetry ? baseMessages : [...baseMessages, { id: nextId(), role: 'user', text: trimmed }]);
        setIsSending(true);

        const payloadBody: AskKnowledgeQuestionPayload = {
            question: trimmed,
            ...(activeThreadId ? { threadId: activeThreadId } : {}),
            ...(history.length > 0 ? { history } : {}),
        };
        const handle = onAsk(payloadBody);
        inFlightRef.current = handle;

        try {
            const response = await handle.unwrap();
            const payload = response.data;
            if (payload?.threadId && payload.threadId !== activeThreadId) {
                onThreadIdChange?.(payload.threadId);
            }
            const answerText =
                payload?.answer || "I couldn't find an answer to that in our published MERGE guides yet.";
            setMessages((prev) => [
                ...prev,
                {
                    id: nextId(),
                    role: 'assistant',
                    text: answerText,
                    navigation: payload?.navigation ?? [],
                },
            ]);
        } catch (error: unknown) {
            const aborted =
                typeof error === 'object' &&
                error !== null &&
                'name' in error &&
                (error as { name?: string }).name === 'AbortError';
            if (aborted) {
                setMessages((prev) => [...prev, { id: nextId(), role: 'assistant', text: 'Request cancelled.' }]);
            } else {
                setLastFailedQuestion(trimmed);
                setMessages((prev) => [
                    ...prev,
                    {
                        id: nextId(),
                        role: 'assistant',
                        text: 'Unable to reach the knowledge assistant right now.',
                        isError: true,
                    },
                ]);
            }
        } finally {
            inFlightRef.current = null;
            setIsSending(false);
        }
    };

    const handleFormSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        await submitQuestion(question);
    };

    const handleAbort = () => {
        inFlightRef.current?.abort();
    };

    return (
        <section
            className={[
                styles.panel,
                variant === 'admin' ? styles.adminVariant : '',
                fillHeight ? styles.fillHeight : '',
            ]
                .filter(Boolean)
                .join(' ')}
            aria-label={title}
        >
            <div className={styles.header}>
                <div>
                    <h2 className={styles.title}>{title}</h2>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>
                {messages.length > 0 && (
                    <button
                        type="button"
                        className={styles.clearBtn}
                        onClick={() => {
                            inFlightRef.current?.abort();
                            setMessages([]);
                            setLastFailedQuestion(null);
                        }}
                    >
                        Clear
                    </button>
                )}
            </div>

            <div ref={threadRef} className={styles.thread} aria-live="polite">
                {isThreadLoading && <p className={styles.emptyNote}>Loading conversation&hellip;</p>}
                {!isThreadLoading && messages.length === 0 && !isSending && (
                    <p className={styles.emptyNote}>Ask a general question about MERGE guides.</p>
                )}
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`${styles.bubble} ${
                            msg.role === 'user' ? styles.userBubble : styles.assistantBubble
                        } ${msg.isError ? styles.errorBubble : ''}`}
                    >
                        <span>{msg.text}</span>
                        {msg.navigation && msg.navigation.length > 0 && (
                            <div className={styles.navRow}>
                                {msg.navigation.map((nav) => {
                                    const targetRoute = ALLOWLISTED_ROUTES[nav.target];
                                    if (!targetRoute) return null;
                                    return (
                                        <button
                                            key={`${msg.id}-${nav.target}`}
                                            type="button"
                                            className={styles.navBtn}
                                            onClick={() => navigate(targetRoute)}
                                        >
                                            {nav.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ))}
                {isSending && (
                    <div className={`${styles.bubble} ${styles.assistantBubble} ${styles.thinkingBubble}`}>
                        <span>Thinking...</span>
                    </div>
                )}
                {lastFailedQuestion && !isSending && (
                    <div>
                        <button
                            type="button"
                            className={styles.retryBtn}
                            onClick={() => submitQuestion(lastFailedQuestion, true)}
                        >
                            Retry Last Question
                        </button>
                    </div>
                )}
            </div>

            <form className={styles.form} onSubmit={handleFormSubmit}>
                <input
                    className={styles.input}
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder={placeholder}
                    maxLength={2000}
                    aria-label={placeholder}
                    disabled={isSending}
                />
                {isSending ? (
                    <button type="button" className={styles.cancelBtn} onClick={handleAbort}>
                        Cancel
                    </button>
                ) : (
                    <button type="submit" className={styles.submitBtn} disabled={!question.trim()}>
                        Ask
                    </button>
                )}
            </form>
        </section>
    );
};
