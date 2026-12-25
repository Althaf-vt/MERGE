import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { useGetActiveSessionQuery, useStartSessionMutation, useEndSessionMutation } from '../api/scene-partner.api';
import { useSceneScenarios } from '../hooks/use-scene-scenarios.hook';
import { useSceneSession } from '../hooks/use-scene-session.hook';
import { useSceneHistory } from '../hooks/use-scene-history.hook';
import { ScenePartnerHome } from '../components/scene-partner-home.component';
import { SimulationChat } from '../components/simulation-chat.component';
import { SessionSummaryModal } from '../components/session-summary-modal.component';
import { SessionHistoryList } from '../components/session-history-list.component';
import { ScenePartnerToastContainer } from '../components/scene-partner-toast.component';
import { UpgradePlanModal, useGetPlansQuery } from '../../billing';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import type { SceneSessionDto, SimulationType } from '../types/scene-partner.types';
import styles from './scene-partner.module.css';

export const ScenePartnerPage: React.FC = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const scenePartnerEnabled = publicSettings?.scenePartnerEnabled ?? true;
    const coachingModeEnabled = publicSettings?.coachingModeEnabled ?? true;
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;

    const [mainTab, setMainTab] = useState<'SCENARIOS' | 'HISTORY'>('SCENARIOS');
    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

    // Summary debrief modal state
    const [summaryModalSession, setSummaryModalSession] = useState<SceneSessionDto | null>(null);
    const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

    // Plans query for upgrade modal
    const { data: plansResponse, isLoading: isPlansLoading } = useGetPlansQuery(undefined, {
        skip: !canPurchaseSubscriptions,
    });

    // Starting session mutation state
    const [startingScenarioId, setStartingScenarioId] = useState<string | null>(null);
    const [startSession] = useStartSessionMutation();
    const [endActiveSession, { isLoading: isEndingActive }] = useEndSessionMutation();

    // Active session query for hub banner
    const { data: activeSessionResponse } = useGetActiveSessionQuery(undefined, {
        skip: !scenePartnerEnabled,
    });
    const activeSession = activeSessionResponse?.data ?? null;

    // Scenarios Hook
    const {
        scenarios,
        isLoading: isScenariosLoading,
        isError: isScenariosError,
        error: scenariosError,
        refetch: refetchScenarios,
    } = useSceneScenarios();

    // History Hook
    const {
        sessions: historySessions,
        total: historyTotal,
        page: historyPage,
        setPage: setHistoryPage,
        totalPages: historyTotalPages,
        hasNextPage: historyHasNextPage,
        hasPreviousPage: historyHasPreviousPage,
        isLoading: isHistoryLoading,
        isError: isHistoryError,
        error: historyError,
        refetch: refetchHistory,
        handleDeleteSession,
        deletingSessionId,
    } = useSceneHistory();

    // Active Simulation Hook (for when user is in simulation view)
    const {
        session: currentSimSession,
        handleSendMessage,
        isSendingTurn,
        handlePause,
        isPausing,
        handleResume,
        isResuming,
        handleEnd,
        isEnding,
        handleToggleCoaching,
        isUpdatingCoaching,
        formattedTime,
        isTimerExpired,
        isError: isSimSessionError,
        error: simSessionError,
    } = useSceneSession(activeSessionId || undefined);

    const hasAutoEndedRef = useRef(false);
    const dismissedEndingRef = useRef(false);
    const [prevCompletedSessionId, setPrevCompletedSessionId] = useState<string | null>(null);

    if (
        currentSimSession?.status === 'COMPLETED' &&
        currentSimSession.summary &&
        currentSimSession.id !== prevCompletedSessionId &&
        !isSummaryModalOpen
    ) {
        setPrevCompletedSessionId(currentSimSession.id);
        setSummaryModalSession(currentSimSession);
        setIsSummaryModalOpen(true);
        setActiveSessionId(null);
    }

    const handleEndCurrentSimulation = useCallback(async () => {
        dismissedEndingRef.current = false;
        try {
            const ended = await handleEnd();
            if (dismissedEndingRef.current) {
                if (ended?.data) {
                    toast.success('Session debrief saved to Session History.');
                }
                return;
            }
            if (ended?.data) {
                setSummaryModalSession(ended.data);
                setIsSummaryModalOpen(true);
            }
            setActiveSessionId(null);
        } catch (err: unknown) {
            const errorMsg = getErrorMessage(err, 'Failed to end practice session.');
            toast.error(errorMsg);
            console.error('Failed to end current simulation:', err);
        }
    }, [handleEnd]);

    const handleDismissEnding = useCallback(() => {
        dismissedEndingRef.current = true;
        setActiveSessionId(null);
        toast.info('Generating your debrief in the background. You can view it anytime in Session History.');
    }, []);

    useEffect(() => {
        hasAutoEndedRef.current = false;
    }, [activeSessionId]);

    // Automatically conclude practice session and debrief when time expires
    useEffect(() => {
        if (
            isTimerExpired &&
            activeSessionId &&
            currentSimSession?.status === 'IN_PROGRESS' &&
            !isEnding &&
            !hasAutoEndedRef.current
        ) {
            hasAutoEndedRef.current = true;
            toast.info('Session duration reached. Concluding your rehearsal and generating debrief...');
            void handleEndCurrentSimulation();
        }
    }, [isTimerExpired, activeSessionId, currentSimSession?.status, isEnding, handleEndCurrentSimulation]);

    const handleStartPracticeFromHome = async (payload: {
        scenarioId?: string;
        simulationType: SimulationType;
        targetUserId?: string;
        partnerName: string;
        customPrompt?: string;
        customTitle?: string;
        isCoachingEnabled?: boolean;
    }) => {
        if (!scenePartnerEnabled) {
            toast.error('Scene Partner is currently disabled by platform settings.');
            return;
        }
        try {
            setStartingScenarioId(payload.scenarioId || 'custom');
            const res = await startSession({
                scenarioId: payload.scenarioId,
                simulationType: payload.simulationType,
                targetUserId: payload.targetUserId,
                customPrompt: payload.customPrompt,
                customTitle: payload.customTitle,
                isCoachingEnabled: coachingModeEnabled ? payload.isCoachingEnabled : false,
            }).unwrap();

            if (res.data) {
                setActiveSessionId(res.data.id);
            }
        } catch (err: unknown) {
            const errorMsg = getErrorMessage(err, 'Failed to start practice session.');
            if (
                errorMsg.toLowerCase().includes('subscription') ||
                errorMsg.toLowerCase().includes('premium') ||
                errorMsg.toLowerCase().includes('upgrade') ||
                errorMsg.toLowerCase().includes('quota')
            ) {
                if (canPurchaseSubscriptions) {
                    setIsUpgradeModalOpen(true);
                } else {
                    toast.info(errorMsg);
                }
            } else {
                toast.error(errorMsg);
            }
            console.error('Failed to start scene session:', err);
        } finally {
            setStartingScenarioId(null);
        }
    };

    const handleEndBannerSession = async () => {
        if (!activeSession) return;
        try {
            const res = await endActiveSession({ sessionId: activeSession.id }).unwrap();
            toast.success('Session ended.');
            if (res.data?.summary) {
                setSummaryModalSession(res.data);
                setIsSummaryModalOpen(true);
            }
        } catch (err: unknown) {
            const errorMsg = getErrorMessage(err, 'Failed to end active session.');
            toast.error(errorMsg);
            console.error('Failed to end active session from banner:', err);
        }
    };

    const handleOpenSummary = (session: SceneSessionDto) => {
        setSummaryModalSession(session);
        setIsSummaryModalOpen(true);
    };

    const handleRestartCurrentSimulation = async () => {
        if (!currentSimSession) return;
        try {
            await handleEnd();
            await handleStartPracticeFromHome({
                scenarioId: currentSimSession.scenarioId,
                simulationType: currentSimSession.simulationType,
                targetUserId: currentSimSession.targetUserId ?? undefined,
                partnerName: currentSimSession.simulationType === 'MATCH_BASED' ? 'Match Partner' : 'Generic Partner',
            });
        } catch (err: unknown) {
            const errorMsg = getErrorMessage(err, 'Failed to restart simulation.');
            toast.error(errorMsg);
            console.error('Failed to restart simulation:', err);
        }
    };

    const handlePracticeAgainFromSummary = (session: SceneSessionDto) => {
        setIsSummaryModalOpen(false);
        handleStartPracticeFromHome({
            scenarioId: session.scenarioId,
            simulationType: session.simulationType,
            targetUserId: session.targetUserId ?? undefined,
            partnerName: session.simulationType === 'MATCH_BASED' ? 'Match Partner' : 'Generic Partner',
        });
    };

    const handleTryNewScenarioFromSummary = () => {
        setIsSummaryModalOpen(false);
        setActiveSessionId(null);
        setMainTab('SCENARIOS');
    };

    const handleReturnToMatchesFromSummary = () => {
        setIsSummaryModalOpen(false);
        setActiveSessionId(null);
        navigate(APP_ROUTES.APP.CONNECTIONS);
    };

    // If active session ID is set but failed to load from backend
    if (activeSessionId && isSimSessionError) {
        return (
            <main className={styles.pageContainer}>
                <ScenePartnerToastContainer />
                <div
                    className={styles.contentWrapper}
                    style={{ maxWidth: '760px', padding: '3rem 1rem', textAlign: 'center' }}
                >
                    <div
                        style={{
                            background: '#FEF2F2',
                            border: '1px solid #FCA5A5',
                            borderRadius: '10px',
                            padding: '1.5rem',
                            color: '#991B1B',
                        }}
                    >
                        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', fontWeight: 700 }}>
                            Unable to Load Rehearsal Session
                        </h3>
                        <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.82rem', color: '#6B7280', lineHeight: 1.4 }}>
                            {getErrorMessage(
                                simSessionError,
                                'The requested practice session could not be found or loaded from the server.',
                            )}
                        </p>
                        <button
                            type="button"
                            onClick={() => setActiveSessionId(null)}
                            className={styles.backButton}
                            style={{ margin: '0 auto', display: 'inline-flex' }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                            </svg>
                            <span>Back to Scene Partner</span>
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    // If currently inside an active simulation chat session
    if (activeSessionId && currentSimSession) {
        return (
            <main className={`${styles.pageContainer} ${styles.chatPageContainer}`}>
                <ScenePartnerToastContainer />
                <motion.div
                    key={`sim-${currentSimSession.id}`}
                    className={styles.chatContentWrapper}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: SILK_EASE }}
                >
                    <SimulationChat
                        session={currentSimSession}
                        onSendMessage={handleSendMessage}
                        onPause={handlePause}
                        onResume={handleResume}
                        onEnd={handleEndCurrentSimulation}
                        onRestart={handleRestartCurrentSimulation}
                        onBack={() => setActiveSessionId(null)}
                        onDismissEnding={handleDismissEnding}
                        onToggleCoaching={coachingModeEnabled ? handleToggleCoaching : undefined}
                        isUpdatingCoaching={isUpdatingCoaching}
                        isSendingTurn={isSendingTurn}
                        isPausing={isPausing}
                        isResuming={isResuming}
                        isEnding={isEnding}
                        formattedTime={formattedTime}
                        isTimerExpired={isTimerExpired}
                    />
                </motion.div>

                <SessionSummaryModal
                    isOpen={isSummaryModalOpen}
                    onClose={() => setIsSummaryModalOpen(false)}
                    session={summaryModalSession}
                    onPracticeAgain={handlePracticeAgainFromSummary}
                    onTryNewScenario={handleTryNewScenarioFromSummary}
                    onReturnToMatches={handleReturnToMatchesFromSummary}
                />
            </main>
        );
    }

    return (
        <main className={styles.pageContainer}>
            <ScenePartnerToastContainer />
            <div className={styles.contentWrapper}>
                <AnimatePresence mode="wait">
                    {mainTab === 'SCENARIOS' ? (
                        <motion.div
                            key="scene-scenarios"
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                        >
                            <ScenePartnerHome
                                scenarios={scenarios}
                                isLoadingScenarios={isScenariosLoading}
                                isStarting={Boolean(startingScenarioId)}
                                onStartPractice={handleStartPracticeFromHome}
                                onViewHistory={() => setMainTab('HISTORY')}
                                activeSession={activeSession}
                                onResumeActive={() => activeSession && setActiveSessionId(activeSession.id)}
                                onEndActive={handleEndBannerSession}
                                isEndingActive={isEndingActive}
                                isScenariosError={isScenariosError}
                                scenariosErrorMessage={getErrorMessage(
                                    scenariosError,
                                    'Failed to load practice scenarios.',
                                )}
                                onRetryScenarios={refetchScenarios}
                            />
                        </motion.div>
                    ) : (
                        <motion.section
                            key="scene-history"
                            aria-label="Practice History"
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                        >
                            <div style={{ marginBottom: '1.25rem' }}>
                                <motion.button
                                    type="button"
                                    className={styles.backButton}
                                    onClick={() => setMainTab('SCENARIOS')}
                                    whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                >
                                    <svg
                                        width="15"
                                        height="15"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                                    </svg>
                                    <span>Back to Scene Partner</span>
                                </motion.button>
                            </div>

                            <SessionHistoryList
                                sessions={historySessions}
                                total={historyTotal}
                                page={historyPage}
                                totalPages={historyTotalPages}
                                onPageChange={setHistoryPage}
                                hasNextPage={historyHasNextPage}
                                hasPreviousPage={historyHasPreviousPage}
                                isLoading={isHistoryLoading}
                                isError={isHistoryError}
                                errorMessage={getErrorMessage(historyError, 'Failed to load past sessions.')}
                                onRetry={refetchHistory}
                                onViewSummary={handleOpenSummary}
                                onPracticeAgain={handlePracticeAgainFromSummary}
                                onContinueSession={(session) => setActiveSessionId(session.id)}
                                onStartNewSession={() => setMainTab('SCENARIOS')}
                                onDeleteSession={handleDeleteSession}
                                deletingSessionId={deletingSessionId}
                            />
                        </motion.section>
                    )}
                </AnimatePresence>
            </div>

            <SessionSummaryModal
                isOpen={isSummaryModalOpen}
                onClose={() => setIsSummaryModalOpen(false)}
                session={summaryModalSession}
                onPracticeAgain={handlePracticeAgainFromSummary}
                onTryNewScenario={handleTryNewScenarioFromSummary}
                onReturnToMatches={handleReturnToMatchesFromSummary}
            />

            <UpgradePlanModal
                isOpen={isUpgradeModalOpen && canPurchaseSubscriptions}
                onClose={() => setIsUpgradeModalOpen(false)}
                plans={plansResponse?.data ?? []}
                isLoading={isPlansLoading}
                onUpgrade={() => {
                    if (!canPurchaseSubscriptions) return;
                    setIsUpgradeModalOpen(false);
                    navigate(APP_ROUTES.PROFILE.BILLING);
                }}
            />
        </main>
    );
};
