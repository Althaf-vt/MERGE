import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppSelector } from '../../../app/hooks';
import {
    useInitializeSessionMutation,
    useProcessMessageMutation,
    useFinalizeSessionMutation,
} from '../api/casting-director.api';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import styles from './casting-director.module.css';
import type { CastingSession } from '../types/casting.types';

const formatMessageTime = (timestamp: Date | string | undefined): string => {
    if (!timestamp) return '';
    const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

const DirectorMark = ({ size = 18 }: { size?: number }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
    >
        <circle cx="9.5" cy="12" r="5.5" fill="rgba(109, 40, 217, 0.14)" stroke="#6D28D9" strokeWidth="1.75" />
        <circle cx="14.5" cy="12" r="5.5" fill="rgba(219, 39, 119, 0.12)" stroke="#DB2777" strokeWidth="1.75" />
        <circle cx="12" cy="12" r="1.5" fill="#6D28D9" />
    </svg>
);

export const CastingDirectorPage = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();

    // Pull the user from Redux state to check completion status
    const { user } = useAppSelector((state) => state.auth);

    const [initializeSession, { isLoading: isInitializing }] = useInitializeSessionMutation();
    const [processMessage, { isLoading: isProcessing }] = useProcessMessageMutation();
    const [finalizeSession, { isLoading: isFinalizing }] = useFinalizeSessionMutation();

    const [session, setSession] = useState<CastingSession | null>(null);
    const [inputValue, setInputValue] = useState('');
    const transcriptRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const effectRan = useRef(false);

    // Guard: Prevent users from repeating the interview if already completed
    useEffect(() => {
        if (user?.castingDirectorCompleted) {
            navigate('/', { replace: true });
        }
    }, [user, navigate]);

    // Initialize session on mount
    useEffect(() => {
        // Prevent React 18 Strict Mode double-firing and block if already completed
        if (effectRan.current || user?.castingDirectorCompleted) return;
        effectRan.current = true;

        const init = async () => {
            try {
                const res = await initializeSession().unwrap();
                if (res.data) {
                    setSession(res.data);
                }
            } catch (err: unknown) {
                console.error('Failed to initialize casting session', err);
            }
        };

        init();
    }, [initializeSession, user]);

    // Auto-scroll to bottom of chat transcript only (never scroll document)
    useEffect(() => {
        const el = transcriptRef.current;
        if (!el) return;
        el.scrollTo({
            top: el.scrollHeight,
            behavior: shouldReduceMotion ? 'auto' : 'smooth',
        });
    }, [session?.transcript, isProcessing, session?.status, shouldReduceMotion]);

    // Watch for ANALYZING status to trigger finalization
    useEffect(() => {
        if (session?.status === 'ANALYZING' && !isFinalizing) {
            const finalize = async () => {
                try {
                    await finalizeSession().unwrap();
                    // Force hard redirect to homepage to refresh Redux session state
                    window.location.href = '/';
                } catch (err: unknown) {
                    console.error('Failed to finalize session', err);
                }
            };
            // Add a slight delay so the user can read the final AI message
            const timer = setTimeout(finalize, 3000);
            return () => clearTimeout(timer);
        }
    }, [session?.status, isFinalizing, finalizeSession]);

    const resizeTextarea = useCallback(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }, []);

    useEffect(() => {
        resizeTextarea();
    }, [inputValue, resizeTextarea]);

    const submitMessage = async () => {
        if (!inputValue.trim() || isProcessing || session?.status !== 'IN_PROGRESS') return;

        const messageContent = inputValue.trim();
        setInputValue('');

        // Optimistically update UI
        setSession((prev) =>
            prev
                ? {
                      ...prev,
                      transcript: [
                          ...prev.transcript,
                          { role: 'user', content: messageContent, timestamp: new Date().toISOString() },
                      ],
                  }
                : null,
        );

        try {
            const res = await processMessage({ content: messageContent }).unwrap();
            if (res.data) {
                setSession(res.data);
            }
        } catch (err: unknown) {
            console.error('Failed to send message', err);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        await submitMessage();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void submitMessage();
        }
    };

    const isAnalyzing = session?.status === 'ANALYZING';
    const isInputDisabled = isProcessing || session?.status !== 'IN_PROGRESS';
    const maxTurns = session?.maxTurns && session.maxTurns > 0 ? session.maxTurns : 0;
    const currentStep = maxTurns > 0 ? Math.min((session?.turnCount ?? 0) + 1, maxTurns) : 0;
    const progressRatio = isAnalyzing ? 1 : maxTurns > 0 ? Math.min((session?.turnCount ?? 0) / maxTurns, 1) : 0;

    if (isInitializing && !session) {
        return (
            <div className={styles.pageContainer}>
                <div className={styles.ambientViolet} aria-hidden="true" />
                <div className={styles.ambientRose} aria-hidden="true" />

                <motion.div
                    className={styles.loadingCard}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.45, ease: EXPO_EASE }}
                >
                    <div className={styles.loadingEmblemWrap}>
                        {!shouldReduceMotion && (
                            <motion.span
                                className={styles.loadingPulseRing}
                                aria-hidden="true"
                                animate={{ scale: [1, 1.35], opacity: [0.45, 0] }}
                                transition={{ duration: 2.2, repeat: Infinity, ease: SILK_EASE }}
                            />
                        )}
                        <div className={styles.directorMedallion}>
                            <DirectorMark size={24} />
                        </div>
                    </div>
                    <h2 className={styles.loadingTitle}>Connecting to Casting Director</h2>
                    <p className={styles.loadingSubtitle}>Preparing your private compatibility interview...</p>
                </motion.div>
            </div>
        );
    }

    return (
        <div className={styles.pageContainer}>
            <div className={styles.ambientViolet} aria-hidden="true" />
            <div className={styles.ambientRose} aria-hidden="true" />

            <motion.section
                className={styles.chatWindow}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: EXPO_EASE }}
                aria-label="Casting Director interview"
            >
                <header className={styles.header}>
                    <div className={styles.headerIdentity}>
                        <div className={styles.directorMedallionWrap}>
                            <div className={styles.directorMedallion}>
                                <DirectorMark size={20} />
                            </div>
                            <span
                                className={`${styles.liveDot} ${isAnalyzing ? styles.liveDotAnalyzing : ''}`}
                                aria-hidden="true"
                            />
                        </div>

                        <div className={styles.headerText}>
                            <h1 className={styles.headerTitle}>Casting Director</h1>
                            <p className={styles.subtitle}>A short conversation to understand your personality</p>
                        </div>
                    </div>

                    {maxTurns > 0 && (
                        <div className={styles.progressGroup}>
                            <span className={styles.progressLabel}>
                                {isAnalyzing ? 'Finalizing' : `Step ${currentStep} of ${maxTurns}`}
                            </span>
                            <div
                                className={styles.progressTrack}
                                role="progressbar"
                                aria-valuenow={Math.round(progressRatio * 100)}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label="Interview progress"
                            >
                                <motion.div
                                    className={styles.progressFill}
                                    initial={false}
                                    animate={{ scaleX: Math.max(progressRatio, 0.12) }}
                                    transition={{ duration: 0.45, ease: SILK_EASE }}
                                />
                            </div>
                        </div>
                    )}
                </header>

                <div ref={transcriptRef} className={styles.transcriptArea}>
                    <AnimatePresence initial={false}>
                        {session?.transcript.map((msg, index) => {
                            const isAi = msg.role === 'ai';
                            const timeLabel = formatMessageTime(msg.timestamp);
                            return (
                                <motion.div
                                    key={`${msg.role}-${index}-${String(msg.timestamp)}`}
                                    className={`${styles.messageRow} ${isAi ? styles.aiRow : styles.userRow}`}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{ duration: 0.3, ease: SILK_EASE }}
                                >
                                    {isAi && (
                                        <div className={styles.miniAvatar} aria-hidden="true">
                                            <DirectorMark size={15} />
                                        </div>
                                    )}

                                    <div
                                        className={`${styles.bubble} ${
                                            isAi ? styles.incomingBubble : styles.outgoingBubble
                                        }`}
                                    >
                                        <p className={styles.messageText}>{msg.content}</p>
                                        {timeLabel && (
                                            <div className={styles.bubbleMeta}>
                                                <span className={styles.timeText}>{timeLabel}</span>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>

                    <AnimatePresence>
                        {isProcessing && (
                            <motion.div
                                key="typing-indicator"
                                className={`${styles.messageRow} ${styles.aiRow}`}
                                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                transition={{ duration: 0.22, ease: SILK_EASE }}
                            >
                                <div className={styles.miniAvatar} aria-hidden="true">
                                    <DirectorMark size={15} />
                                </div>
                                <div className={styles.typingIndicator} aria-label="Casting Director is typing">
                                    <span />
                                    <span />
                                    <span />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <AnimatePresence>
                        {isAnalyzing && (
                            <motion.div
                                key="analyzing-status"
                                className={styles.analyzingBanner}
                                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.35, ease: SILK_EASE }}
                            >
                                <span className={styles.analyzingSpinner} aria-hidden="true" />
                                <span>Wrapping up your profile and preparing your matches...</span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <form className={styles.inputArea} onSubmit={handleSendMessage}>
                    <div className={styles.composerShell}>
                        <textarea
                            ref={textareaRef}
                            rows={1}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={isAnalyzing ? 'Finalizing your profile...' : 'Share your thoughts...'}
                            disabled={isInputDisabled}
                            className={styles.textInput}
                            aria-label="Your response"
                            autoFocus
                        />
                        <motion.button
                            type="submit"
                            disabled={!inputValue.trim() || isInputDisabled}
                            className={styles.sendButton}
                            aria-label="Send response"
                            whileHover={
                                !inputValue.trim() || isInputDisabled || shouldReduceMotion
                                    ? undefined
                                    : { scale: 1.07 }
                            }
                            whileTap={
                                !inputValue.trim() || isInputDisabled || shouldReduceMotion
                                    ? undefined
                                    : { scale: 0.92 }
                            }
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        >
                            <svg
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <line x1="22" y1="2" x2="11" y2="13" />
                                <polygon points="22 2 15 22 11 13 2 9 22 2" />
                            </svg>
                        </motion.button>
                    </div>
                </form>
            </motion.section>
        </div>
    );
};
