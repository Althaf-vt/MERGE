import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../constants/app-routes.constant';
import type { ApiResponse } from '../../types/api-response.types';
import { KnowledgeChatThinkingIndicator } from './KnowledgeChatThinkingIndicator';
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
    readonly variant: 'member' | 'admin';
    readonly fillHeight?: boolean;
    readonly hideHeader?: boolean;
    readonly activeThreadId?: string | null;
    readonly initialMessages?: readonly KnowledgeChatThreadMessageDto[];
    readonly isThreadLoading?: boolean;
    readonly threadLoadError?: string | null;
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
    hideHeader = false,
    activeThreadId = null,
    initialMessages,
    isThreadLoading = false,
    threadLoadError = null,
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
    const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
    const inFlightRef = useRef<AbortableAskHandle | null>(null);
    const threadRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const messageSeqRef = useRef(0);
    const copyTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            inFlightRef.current?.abort();
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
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
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }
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

    const handleTextareaChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        setQuestion(event.target.value);
        const el = event.target;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    };

    const handleTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void submitQuestion(question);
        }
    };

    const handleAbort = () => {
        inFlightRef.current?.abort();
    };

    const handleCopyMessage = async (messageId: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedMessageId(messageId);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedMessageId(null);
            }, 1500);
        } catch {
            // Clipboard API unavailable
        }
    };

    const isEmpty = !isThreadLoading && !threadLoadError && messages.length === 0 && !isSending;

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
            {!hideHeader && (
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
            )}

            <div
                ref={threadRef}
                className={[styles.thread, isEmpty ? styles.emptyThread : ''].filter(Boolean).join(' ')}
                aria-live="polite"
            >
                {isThreadLoading && <p className={styles.loadingNote}>Loading conversation&hellip;</p>}
                {!isThreadLoading && threadLoadError && (
                    <p className={[styles.loadingNote, styles.errorBubble].join(' ')} role="alert">
                        {threadLoadError}
                    </p>
                )}
                {isEmpty && (
                    <div className={styles.emptyState}>
                        <h3 className={styles.emptyTitle}>How can I help today?</h3>
                        <p className={styles.emptySubtitle}>{subtitle}</p>
                    </div>
                )}
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={[
                            styles.bubble,
                            msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
                            msg.isError ? styles.errorBubble : '',
                        ]
                            .filter(Boolean)
                            .join(' ')}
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
                        {msg.role === 'assistant' && !msg.isError && (
                            <div className={styles.assistantFooter}>
                                <button
                                    type="button"
                                    className={styles.copyBtn}
                                    onClick={() => void handleCopyMessage(msg.id, msg.text)}
                                    aria-label={copiedMessageId === msg.id ? 'Copied response' : 'Copy response'}
                                    title={copiedMessageId === msg.id ? 'Copied' : 'Copy'}
                                >
                                    {copiedMessageId === msg.id ? (
                                        <>
                                            <svg
                                                aria-hidden="true"
                                                width="13"
                                                height="13"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.2"
                                            >
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                            <span>Copied</span>
                                        </>
                                    ) : (
                                        <svg
                                            aria-hidden="true"
                                            width="13"
                                            height="13"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                        >
                                            <rect x="9" y="9" width="13" height="13" rx="2" />
                                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                ))}
                {isSending && <KnowledgeChatThinkingIndicator variant={variant} />}
                {lastFailedQuestion && !isSending && (
                    <div>
                        <button
                            type="button"
                            className={styles.retryBtn}
                            onClick={() => void submitQuestion(lastFailedQuestion, true)}
                        >
                            Retry Last Question
                        </button>
                    </div>
                )}
            </div>

            <form className={styles.composerCard} onSubmit={(e) => void handleFormSubmit(e)}>
                <textarea
                    ref={textareaRef}
                    className={styles.textarea}
                    rows={1}
                    value={question}
                    onChange={handleTextareaChange}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder={placeholder}
                    maxLength={2000}
                    aria-label={placeholder}
                    disabled={isSending}
                />
                <div className={styles.composerFooter}>
                    <span className={styles.composerHint}>Enter to send</span>
                    {isSending ? (
                        <button
                            type="button"
                            className={styles.stopBtn}
                            onClick={handleAbort}
                            aria-label="Stop generating"
                            title="Stop"
                        >
                            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                                <rect x="5" y="5" width="14" height="14" rx="2" />
                            </svg>
                        </button>
                    ) : (
                        <button
                            type="submit"
                            className={styles.sendBtn}
                            disabled={!question.trim()}
                            aria-label="Send question"
                            title="Send"
                        >
                            <svg
                                aria-hidden="true"
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                            >
                                <line x1="12" y1="19" x2="12" y2="5" />
                                <polyline points="5 12 12 5 19 12" />
                            </svg>
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
};
