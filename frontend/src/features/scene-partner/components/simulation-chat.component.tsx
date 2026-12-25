import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import type { EndingStageConfig, InlineCoachCardProps, SimulationChatProps } from '../types/scene-partner.types';
import styles from './simulation-chat.module.css';

const InlineCoachCard: React.FC<InlineCoachCardProps> = ({ variant, title, icon, content }) => {
    const [isExpanded, setIsExpanded] = useState(true);
    const shouldReduceMotion = useReducedMotion();

    const isObservation = variant === 'observation';
    const cardClass = isObservation ? styles.coachInterventionCard : styles.suggestedResponseCard;
    const titleClass = isObservation ? styles.coachInterventionTitle : styles.suggestedResponseTitle;
    const bodyClass = isObservation ? styles.coachInterventionBody : styles.coachTipBody;

    return (
        <div className={`${cardClass} ${isExpanded ? styles.cardExpanded : styles.cardCollapsed}`}>
            <button
                type="button"
                className={styles.collapsibleHeaderBtn}
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-expanded={isExpanded}
            >
                <div className={styles.collapsibleTitleRow}>
                    {icon}
                    <span className={titleClass}>{title}</span>
                </div>
                <svg
                    className={`${styles.chevronIcon} ${isExpanded ? styles.chevronOpen : ''}`}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.p
                        className={bodyClass}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                    >
                        {content}
                    </motion.p>
                )}
            </AnimatePresence>
        </div>
    );
};

const ENDING_STAGES: EndingStageConfig[] = [
    {
        stageLabel: 'Stage 1 of 3: Transcript Analysis',
        title: 'Analyzing Your Conversation...',
        subtitle: 'Reviewing conversation turns, dialogue balance, and active listening across all exchanges.',
        progressPercent: 30,
        tip: 'Asking open-ended follow-up questions signals curiosity and keeps rapport flowing effortlessly.',
        steps: [
            { label: 'Reviewing conversation turns & active listening', state: 'active' },
            { label: 'Evaluating communication score & tone metrics', state: 'waiting' },
            { label: 'Synthesizing actionable coaching takeaways', state: 'waiting' },
        ],
        icon: (
            <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7C3AED"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <path d="M8 10h.01" />
                <path d="M12 10h.01" />
                <path d="M16 10h.01" />
            </svg>
        ),
    },
    {
        stageLabel: 'Stage 2 of 3: Score & Tone Assessment',
        title: 'Evaluating Communication Score & Tone...',
        subtitle: 'Measuring emotional tone, conversational reciprocity, and connection signals.',
        progressPercent: 68,
        tip: 'Balancing playful humor with specific personal details creates authentic rapport.',
        steps: [
            { label: 'Reviewing conversation turns & active listening', state: 'completed' },
            { label: 'Evaluating communication score & tone metrics', state: 'active' },
            { label: 'Synthesizing actionable coaching takeaways', state: 'waiting' },
        ],
        icon: (
            <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7C3AED"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="10" />
                <path d="m16 12-4-4-4 4" />
                <path d="M12 16V8" />
            </svg>
        ),
    },
    {
        stageLabel: 'Stage 3 of 3: Personalized Takeaways',
        title: 'Synthesizing Your Coaching Notes...',
        subtitle: 'Formulating tailored takeaways and high-impact recommendations for real-life conversations.',
        progressPercent: 92,
        tip: 'Suggesting a concrete venue or time signals authentic confidence and prevents stalling.',
        steps: [
            { label: 'Reviewing conversation turns & active listening', state: 'completed' },
            { label: 'Evaluating communication score & tone metrics', state: 'completed' },
            { label: 'Synthesizing actionable coaching takeaways', state: 'active' },
        ],
        icon: (
            <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7C3AED"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
            </svg>
        ),
    },
    {
        stageLabel: 'Finalizing Debrief',
        title: 'Finalizing Your Session Debrief...',
        subtitle: 'Assembling your score breakdown, replay review, and actionable takeaways.',
        progressPercent: 98,
        tip: 'Reviewing practice debriefs helps you internalize high-connection conversation habits.',
        steps: [
            { label: 'Reviewing conversation turns & active listening', state: 'completed' },
            { label: 'Evaluating communication score & tone metrics', state: 'completed' },
            { label: 'Synthesizing actionable coaching takeaways', state: 'completed' },
        ],
        icon: (
            <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7C3AED"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <polyline points="20 6 9 17 4 12" />
            </svg>
        ),
    },
];

export const SimulationChat: React.FC<SimulationChatProps> = ({
    session,
    onSendMessage,
    onPause,
    onResume,
    onEnd,
    onRestart,
    onBack,
    onDismissEnding,
    onToggleCoaching,
    isUpdatingCoaching = false,
    isSendingTurn = false,
    isPausing = false,
    isResuming = false,
    isEnding = false,
    formattedTime,
    partnerName,
    isTimerExpired = false,
}) => {
    const [inputValue, setInputValue] = useState('');
    const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
    const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
    const [endingStageIndex, setEndingStageIndex] = useState(0);
    const [prevIsEnding, setPrevIsEnding] = useState(isEnding);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesStreamRef = useRef<HTMLDivElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);
    const shouldReduceMotion = useReducedMotion();

    const isPaused = session.status === 'PAUSED';
    const isCompleted = session.status === 'COMPLETED';

    if (isEnding !== prevIsEnding) {
        setPrevIsEnding(isEnding);
        setEndingStageIndex(0);
    }

    // Progress through evaluation stages sequentially while ending rehearsal
    useEffect(() => {
        if (!isEnding) return;

        const interval = setInterval(() => {
            setEndingStageIndex((prev) => Math.min(prev + 1, ENDING_STAGES.length - 1));
        }, 2200);

        return () => clearInterval(interval);
    }, [isEnding]);

    useEffect(() => {
        if (!isEnding || !onDismissEnding) return;
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onDismissEnding();
            }
        };
        document.addEventListener('keydown', handleEsc);
        return () => document.removeEventListener('keydown', handleEsc);
    }, [isEnding, onDismissEnding]);

    useEffect(() => {
        if (!isMobileControlsOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
                setIsMobileControlsOpen(false);
            }
        };
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMobileControlsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [isMobileControlsOpen]);

    const currentEndingStage = ENDING_STAGES[endingStageIndex];

    // Check if the pending user message has already been recorded in the authoritative transcript
    const isPendingAlreadyInTranscript =
        pendingUserMessage !== null &&
        session.transcript.some((turn) => turn.role === 'USER' && turn.content.trim() === pendingUserMessage.trim());
    const shouldShowPendingUserMessage = pendingUserMessage !== null && !isPendingAlreadyInTranscript;

    // Lock page-level scroll while chat simulation is active
    useEffect(() => {
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, []);

    // Resolve active partner name
    const resolvedPartnerName =
        partnerName || (session.simulationType === 'MATCH_BASED' ? 'Sarah' : 'Alex (Generic Partner)');

    const partnerInitial = resolvedPartnerName.charAt(0).toUpperCase();

    // Auto-scroll on new transcript entries, typing change, or optimistic turn strictly within the messages stream
    useEffect(() => {
        if (messagesStreamRef.current) {
            messagesStreamRef.current.scrollTo({
                top: messagesStreamRef.current.scrollHeight,
                behavior: 'smooth',
            });
        }
    }, [session.transcript.length, isSendingTurn, shouldShowPendingUserMessage]);

    const handleSend = async () => {
        const text = inputValue.trim();
        if (!text || isSendingTurn || isPaused || isCompleted || isTimerExpired || isEnding) return;
        setInputValue('');
        setPendingUserMessage(text);
        const success = await onSendMessage(text);
        setPendingUserMessage(null);
        if (success === false) {
            // Restore input text on failure so user does not lose message
            setInputValue(text);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className={styles.simulationLayout}>
            {/* Left Sidebar (Partner Profile, Scenario Context & Session Controls) */}
            <aside className={styles.sidebar} aria-label="Simulation Context and Controls">
                {/* 1. Partner Profile Card */}
                <div className={styles.sidebarCard}>
                    <div className={styles.partnerProfileHeader}>
                        <div className={styles.partnerAvatarRing}>
                            <div className={styles.partnerAvatar}>{partnerInitial}</div>
                        </div>
                        <div className={styles.partnerInfo}>
                            <h3 className={styles.partnerName}>{resolvedPartnerName}</h3>
                            <span className={styles.compatibilityBadge}>
                                {session.simulationType === 'MATCH_BASED' ? 'Matched Partner' : 'Practice Partner'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* 2. Current Scenario Card */}
                <div className={styles.sidebarCard}>
                    <div className={styles.cardHeaderRow}>
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
                            <path d="M6 6h10" />
                            <path d="M6 10h10" />
                        </svg>
                        <span className={styles.sidebarSectionTitle}>CURRENT SCENARIO</span>
                    </div>
                    <h4 className={styles.scenarioCardTitle}>{session.scenarioTitle}</h4>
                </div>

                {/* 3. Active Coaching Toggle Card */}
                {onToggleCoaching && (
                    <div className={styles.sidebarCard}>
                        <div className={styles.activeCoachingRow}>
                            <div className={styles.coachingIconBox}>
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
                                    <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
                                    <circle cx="12" cy="12" r="2" />
                                    <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
                                    <path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1" />
                                </svg>
                            </div>
                            <div className={styles.activeCoachingTexts}>
                                <span className={styles.activeCoachingTitle}>Active Coaching</span>
                                <span className={styles.activeCoachingSubtitle}>Real-time feedback</span>
                            </div>
                            <motion.button
                                type="button"
                                className={`${styles.toggleSwitch} ${session.isCoachingEnabled ? styles.toggleSwitchActive : ''}`}
                                onClick={() => onToggleCoaching(!session.isCoachingEnabled)}
                                disabled={isUpdatingCoaching || isCompleted}
                                aria-label={`Toggle Coaching Mode. Currently ${session.isCoachingEnabled ? 'enabled' : 'disabled'}`}
                                aria-checked={session.isCoachingEnabled}
                                role="switch"
                                whileTap={
                                    shouldReduceMotion || isUpdatingCoaching || isCompleted
                                        ? undefined
                                        : { scale: 0.94 }
                                }
                            >
                                <motion.span
                                    className={styles.toggleKnob}
                                    initial={false}
                                    animate={{ x: session.isCoachingEnabled ? 18 : 0 }}
                                    transition={
                                        shouldReduceMotion
                                            ? { duration: 0 }
                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                    }
                                    aria-hidden="true"
                                />
                            </motion.button>
                        </div>
                    </div>
                )}

                {/* 4. Session Actions */}
                <div className={styles.sidebarActionsBlock}>
                    <div className={styles.actionRowGrid}>
                        <motion.button
                            type="button"
                            className={styles.sidebarActionBtn}
                            onClick={isPaused ? onResume : onPause}
                            disabled={isPausing || isResuming || isCompleted}
                            whileHover={
                                shouldReduceMotion || isPausing || isResuming || isCompleted ? undefined : { y: -1 }
                            }
                            whileTap={
                                shouldReduceMotion || isPausing || isResuming || isCompleted
                                    ? undefined
                                    : { scale: 0.96 }
                            }
                        >
                            {isPaused ? (
                                <>
                                    <svg
                                        width="13"
                                        height="13"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                                    </svg>
                                    <span>Resume</span>
                                </>
                            ) : (
                                <>
                                    <svg
                                        width="13"
                                        height="13"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <rect x="6" y="4" width="4" height="16"></rect>
                                        <rect x="14" y="4" width="4" height="16"></rect>
                                    </svg>
                                    <span>Pause</span>
                                </>
                            )}
                        </motion.button>

                        <motion.button
                            type="button"
                            className={styles.sidebarActionBtn}
                            onClick={onRestart}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                        >
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                                <path d="M3 3v5h5" />
                            </svg>
                            <span>Restart</span>
                        </motion.button>

                        <motion.button
                            type="button"
                            className={styles.endSessionBtn}
                            onClick={onEnd}
                            disabled={isEnding || isCompleted}
                            aria-label="End session"
                            whileHover={shouldReduceMotion || isEnding || isCompleted ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion || isEnding || isCompleted ? undefined : { scale: 0.96 }}
                        >
                            {isEnding ? (
                                <>
                                    <svg
                                        className={styles.spinnerIcon}
                                        width="13"
                                        height="13"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        aria-hidden="true"
                                    >
                                        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                                    </svg>
                                    <span>Ending...</span>
                                </>
                            ) : (
                                <>
                                    <svg
                                        width="13"
                                        height="13"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <line x1="18" y1="6" x2="6" y2="18"></line>
                                        <line x1="6" y1="6" x2="18" y2="18"></line>
                                    </svg>
                                    <span>End</span>
                                </>
                            )}
                        </motion.button>
                    </div>
                </div>
            </aside>

            {/* Right Main Chat Pane */}
            <main className={styles.chatPane} aria-label="Conversation Rehearsal Thread">
                {/* AI Evaluation Debrief Loading Overlay (Dynamic multi-stage progression during End Session) */}
                <AnimatePresence>
                    {isEnding && (
                        <motion.div
                            className={styles.endingOverlay}
                            role="status"
                            aria-live="polite"
                            onClick={() => onDismissEnding?.()}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                        >
                            <motion.div
                                className={styles.endingCard}
                                onClick={(e) => e.stopPropagation()}
                                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: SILK_EASE }}
                            >
                                {onDismissEnding && (
                                    <motion.button
                                        type="button"
                                        className={styles.endingCloseBtn}
                                        onClick={onDismissEnding}
                                        aria-label="Close and continue in background"
                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                                    >
                                        <svg
                                            width="16"
                                            height="16"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <line x1="18" y1="6" x2="6" y2="18" />
                                            <line x1="6" y1="6" x2="18" y2="18" />
                                        </svg>
                                    </motion.button>
                                )}
                                <div className={styles.endingIconWrapper}>
                                    <div className={styles.pulseRing} />
                                    <div className={styles.endingIconCore}>{currentEndingStage.icon}</div>
                                </div>

                                <div className={styles.endingBadge}>{currentEndingStage.stageLabel}</div>

                                <h3 className={styles.endingTitle}>{currentEndingStage.title}</h3>
                                <p className={styles.endingSubtitle}>{currentEndingStage.subtitle}</p>

                                <div className={styles.endingStepsList}>
                                    {currentEndingStage.steps.map((step) => {
                                        const isDone = step.state === 'completed';
                                        const isActive = step.state === 'active';

                                        return (
                                            <div
                                                key={step.label}
                                                className={`${styles.endingStepItem} ${
                                                    isActive
                                                        ? styles.stepItemActive
                                                        : isDone
                                                          ? styles.stepItemCompleted
                                                          : ''
                                                }`}
                                            >
                                                <div className={styles.stepLeftRow}>
                                                    {isDone ? (
                                                        <span className={styles.stepCheckIcon} aria-label="Completed">
                                                            <svg
                                                                width="10"
                                                                height="10"
                                                                viewBox="0 0 24 24"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="3.5"
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                            >
                                                                <polyline points="20 6 9 17 4 12" />
                                                            </svg>
                                                        </span>
                                                    ) : isActive ? (
                                                        <span
                                                            className={styles.stepDotActive}
                                                            aria-label="In progress"
                                                        />
                                                    ) : (
                                                        <span className={styles.stepDotWaiting} aria-label="Queued" />
                                                    )}
                                                    <span className={styles.stepLabelText}>{step.label}</span>
                                                </div>
                                                <span className={styles.stepStatusTag}>
                                                    {isDone ? 'Done' : isActive ? 'Analyzing...' : 'Queued'}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className={styles.endingProgressMeta}>
                                    <span className={styles.progressPercentText}>
                                        {currentEndingStage.progressPercent}% analyzed
                                    </span>
                                    <span className={styles.progressEstimatedText}>AI evaluation running</span>
                                </div>

                                <div className={styles.endingProgressBar}>
                                    <div
                                        className={styles.endingProgressFill}
                                        style={{ width: `${currentEndingStage.progressPercent}%` }}
                                    />
                                </div>

                                <div className={styles.endingTipBox}>
                                    <svg
                                        className={styles.endingTipIcon}
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <circle cx="12" cy="12" r="10" />
                                        <line x1="12" y1="16" x2="12" y2="12" />
                                        <line x1="12" y1="8" x2="12.01" y2="8" />
                                    </svg>
                                    <div className={styles.endingTipText}>
                                        <span className={styles.endingTipHeading}>Coach Insight: </span>
                                        <span>{currentEndingStage.tip}</span>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
                {/* Chat Header Bar */}
                <header className={styles.chatHeader}>
                    {/* Mobile Compact Header (matches Messages thread header) */}
                    <div className={styles.mobileHeaderBar}>
                        <div className={styles.mobilePartnerGroup}>
                            {onBack && (
                                <button
                                    type="button"
                                    className={styles.mobileIconBtn}
                                    onClick={onBack}
                                    aria-label="Back to Scene Partner"
                                >
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M15 18l-6-6 6-6" />
                                    </svg>
                                </button>
                            )}
                            <div className={styles.mobileAvatar}>{partnerInitial}</div>
                            <div className={styles.mobilePartnerMeta}>
                                <span className={styles.mobilePartnerName}>{resolvedPartnerName}</span>
                                <span className={styles.mobileScenarioSub}>{session.scenarioTitle}</span>
                            </div>
                        </div>

                        <div className={styles.mobileHeaderRight} ref={mobileMenuRef}>
                            {formattedTime && (
                                <span className={isTimerExpired ? styles.timerExpiredBadge : styles.timerBadge}>
                                    <span>{formattedTime}</span>
                                </span>
                            )}
                            <button
                                type="button"
                                className={`${styles.mobileIconBtn} ${isMobileControlsOpen ? styles.mobileIconBtnActive : ''}`}
                                onClick={() => setIsMobileControlsOpen((prev) => !prev)}
                                aria-label="Session controls"
                                aria-expanded={isMobileControlsOpen}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <circle cx="12" cy="5" r="1.75" />
                                    <circle cx="12" cy="12" r="1.75" />
                                    <circle cx="12" cy="19" r="1.75" />
                                </svg>
                            </button>

                            <AnimatePresence>
                                {isMobileControlsOpen && (
                                    <motion.div
                                        className={styles.mobileControlsMenu}
                                        initial={
                                            shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: -6 }
                                        }
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                                    >
                                        {onToggleCoaching && (
                                            <div className={styles.mobileMenuCoachRow}>
                                                <span className={styles.mobileMenuCoachLabel}>Active Coaching</span>
                                                <motion.button
                                                    type="button"
                                                    className={`${styles.toggleSwitch} ${session.isCoachingEnabled ? styles.toggleSwitchActive : ''}`}
                                                    onClick={() => onToggleCoaching(!session.isCoachingEnabled)}
                                                    disabled={isUpdatingCoaching || isCompleted}
                                                    aria-label="Toggle Active Coaching"
                                                    aria-checked={session.isCoachingEnabled}
                                                    role="switch"
                                                    whileTap={
                                                        shouldReduceMotion || isUpdatingCoaching || isCompleted
                                                            ? undefined
                                                            : { scale: 0.94 }
                                                    }
                                                >
                                                    <motion.span
                                                        className={styles.toggleKnob}
                                                        initial={false}
                                                        animate={{ x: session.isCoachingEnabled ? 18 : 0 }}
                                                        transition={
                                                            shouldReduceMotion
                                                                ? { duration: 0 }
                                                                : {
                                                                      type: 'spring',
                                                                      stiffness: 320,
                                                                      damping: 26,
                                                                      mass: 0.9,
                                                                  }
                                                        }
                                                        aria-hidden="true"
                                                    />
                                                </motion.button>
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            className={styles.mobileMenuItem}
                                            onClick={() => {
                                                setIsMobileControlsOpen(false);
                                                if (isPaused) {
                                                    onResume();
                                                } else {
                                                    onPause();
                                                }
                                            }}
                                            disabled={isPausing || isResuming || isCompleted}
                                        >
                                            {isPaused ? 'Resume Practice' : 'Pause Practice'}
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.mobileMenuItem}
                                            onClick={() => {
                                                setIsMobileControlsOpen(false);
                                                onRestart?.();
                                            }}
                                        >
                                            Restart Session
                                        </button>
                                        <div className={styles.mobileMenuDivider} />
                                        <button
                                            type="button"
                                            className={`${styles.mobileMenuItem} ${styles.mobileMenuDanger}`}
                                            onClick={() => {
                                                setIsMobileControlsOpen(false);
                                                onEnd();
                                            }}
                                            disabled={isEnding || isCompleted}
                                        >
                                            {isEnding ? 'Analyzing...' : 'End Session'}
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Desktop Header */}
                    <div className={styles.desktopHeaderBar}>
                        {onBack && (
                            <motion.button
                                type="button"
                                className={styles.backLink}
                                onClick={onBack}
                                whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <line x1="19" y1="12" x2="5" y2="12"></line>
                                    <polyline points="12 19 5 12 12 5"></polyline>
                                </svg>
                                <span>Back to Scene Partner</span>
                            </motion.button>
                        )}
                        <div className={styles.roleplayTitleRow}>
                            <h2 className={styles.roleplayTitle}>Roleplaying With: {resolvedPartnerName}</h2>
                            <div className={styles.headerRightBadges}>
                                {formattedTime && (
                                    <span
                                        className={isTimerExpired ? styles.timerExpiredBadge : styles.timerBadge}
                                        title={isTimerExpired ? 'Practice time reached' : 'Remaining practice time'}
                                    >
                                        <svg
                                            width="12"
                                            height="12"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <circle cx="12" cy="12" r="10" />
                                            <polyline points="12 6 12 12 16 14" />
                                        </svg>
                                        <span>{formattedTime}</span>
                                    </span>
                                )}
                                <span className={styles.simulationActiveBadge}>
                                    <span className={styles.activeGreenDot} />
                                    {isTimerExpired ? 'DURATION REACHED' : 'SIMULATION ACTIVE'}
                                </span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Messages Stream */}
                <div ref={messagesStreamRef} className={styles.messagesStream} role="log" aria-live="polite">
                    {session.transcript.map((turn, index) => {
                        const isUser = turn.role === 'USER';
                        const coachNote = turn.coachNote;

                        return (
                            <React.Fragment key={`${turn.role}-${index}-${turn.timestamp}`}>
                                <motion.div
                                    className={isUser ? styles.userRow : styles.partnerRow}
                                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: SILK_EASE }}
                                >
                                    {!isUser && <div className={styles.chatPartnerAvatar}>{partnerInitial}</div>}
                                    <div className={isUser ? styles.userBubble : styles.partnerBubble}>
                                        <p className={styles.bubbleText}>{turn.content}</p>
                                    </div>
                                </motion.div>

                                {/* Inline Coach Feedback & Suggested Action (when present) */}
                                {coachNote && (
                                    <div className={styles.inlineCoachContainer}>
                                        {/* Dynamic Tone/Flow Pill (when tone exists) */}
                                        {coachNote.tone && (
                                            <div className={styles.inlinePraisePill}>
                                                <svg
                                                    width="12"
                                                    height="12"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="#7C3AED"
                                                    strokeWidth="2.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <polyline points="20 6 9 17 4 12"></polyline>
                                                </svg>
                                                <span>Tone: {coachNote.tone}</span>
                                            </div>
                                        )}

                                        {/* Coach Observation Card */}
                                        {coachNote.observation && (
                                            <InlineCoachCard
                                                variant="observation"
                                                title="Coach Observation"
                                                icon={
                                                    <svg
                                                        width="16"
                                                        height="16"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="#6B7280"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        aria-hidden="true"
                                                    >
                                                        <circle cx="12" cy="12" r="10"></circle>
                                                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                                                        <line x1="12" y1="17" x2="12.01" y2="17"></line>
                                                    </svg>
                                                }
                                                content={coachNote.observation}
                                            />
                                        )}

                                        {/* Coach Recommendation Card */}
                                        {coachNote.nextTip && (
                                            <InlineCoachCard
                                                variant="recommendation"
                                                title="Coach Recommendation"
                                                icon={
                                                    <svg
                                                        width="14"
                                                        height="14"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="#7C3AED"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        aria-hidden="true"
                                                    >
                                                        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                                                    </svg>
                                                }
                                                content={coachNote.nextTip}
                                            />
                                        )}
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}

                    {/* Optimistic User Turn (rendered immediately upon sending) */}
                    {shouldShowPendingUserMessage && (
                        <div className={styles.userRow}>
                            <div className={styles.userBubble}>
                                <p className={styles.bubbleText}>{pendingUserMessage}</p>
                            </div>
                        </div>
                    )}

                    {/* Simulation Typing Indicator */}
                    {isSendingTurn && (
                        <div className={styles.partnerRow}>
                            <div className={styles.chatPartnerAvatar}>{partnerInitial}</div>
                            <div className={styles.typingBubble}>
                                <span className={styles.typingDot} />
                                <span className={styles.typingDot} />
                                <span className={styles.typingDot} />
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Message Input Bar */}
                <div className={styles.inputArea}>
                    <div className={styles.inputBar}>
                        <textarea
                            className={styles.chatTextarea}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={
                                isTimerExpired
                                    ? 'Practice duration reached. Concluding session...'
                                    : isPaused
                                      ? 'Simulation paused. Click Resume to continue...'
                                      : isCompleted
                                        ? 'Rehearsal concluded.'
                                        : 'Type your response...'
                            }
                            disabled={isSendingTurn || isPaused || isCompleted || isTimerExpired || isEnding}
                            rows={1}
                        />
                        <motion.button
                            type="button"
                            className={styles.sendButton}
                            onClick={handleSend}
                            whileHover={
                                shouldReduceMotion ||
                                !inputValue.trim() ||
                                isSendingTurn ||
                                isPaused ||
                                isCompleted ||
                                isTimerExpired ||
                                isEnding
                                    ? undefined
                                    : { scale: 1.07 }
                            }
                            whileTap={
                                shouldReduceMotion ||
                                !inputValue.trim() ||
                                isSendingTurn ||
                                isPaused ||
                                isCompleted ||
                                isTimerExpired ||
                                isEnding
                                    ? undefined
                                    : { scale: 0.93 }
                            }
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            disabled={
                                !inputValue.trim() ||
                                isSendingTurn ||
                                isPaused ||
                                isCompleted ||
                                isTimerExpired ||
                                isEnding
                            }
                            aria-label="Send response"
                        >
                            <svg
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <line x1="22" y1="2" x2="11" y2="13"></line>
                                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                            </svg>
                        </motion.button>
                    </div>
                </div>
            </main>
        </div>
    );
};
