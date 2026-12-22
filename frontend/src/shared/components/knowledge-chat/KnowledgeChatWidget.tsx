import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../constants/app-routes.constant';
import type { ApiResponse } from '../../types/api-response.types';
import type {
    AskKnowledgeQuestionPayload,
    KnowledgeAskResponseDto,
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
    readonly onAsk: (payload: AskKnowledgeQuestionPayload) => AbortableAskHandle;
}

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
    authSessionKey,
    variant,
    onAsk,
}) => {
    const navigate = useNavigate();
    const [messages, setMessages] = useState<readonly ChatMessageItem[]>([]);
    const [question, setQuestion] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);
    const inFlightRef = useRef<AbortableAskHandle | null>(null);
    const messageSeqRef = useRef(0);

    useEffect(() => {
        inFlightRef.current?.abort();
        inFlightRef.current = null;
        setMessages([]);
        setQuestion('');
        setIsSending(false);
        setLastFailedQuestion(null);
    }, [authSessionKey]);

    useEffect(() => {
        return () => {
            inFlightRef.current?.abort();
        };
    }, []);

    const nextId = (): string => {
        messageSeqRef.current += 1;
        return `kb-msg-${messageSeqRef.current}`;
    };

    const submitQuestion = async (rawText: string) => {
        const trimmed = rawText.trim();
        if (!trimmed || isSending) return;

        setLastFailedQuestion(null);
        setQuestion('');
        setMessages((prev) => [...prev, { id: nextId(), role: 'user', text: trimmed }]);
        setIsSending(true);

        const handle = onAsk({ question: trimmed });
        inFlightRef.current = handle;

        try {
            const response = await handle.unwrap();
            const payload = response.data;
            const answerText = payload?.answer || 'The published guides do not establish an answer to that question.';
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
                typeof error === 'object' && error !== null && 'name' in error && (error as { name?: string }).name === 'AbortError';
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
            className={`${styles.panel} ${variant === 'admin' ? styles.adminVariant : ''}`}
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

            <div className={styles.thread} aria-live="polite">
                {messages.length === 0 && <p className={styles.emptyNote}>Ask a general question about MERGE guides.</p>}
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
                {lastFailedQuestion && !isSending && (
                    <div>
                        <button
                            type="button"
                            className={styles.retryBtn}
                            onClick={() => submitQuestion(lastFailedQuestion)}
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
