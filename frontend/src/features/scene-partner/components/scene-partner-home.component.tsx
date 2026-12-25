import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { useGetConnectionsQuery } from '../../../shared/api/connections.api';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import type { ScenePartnerHomeProps, SelectedPartnerState } from '../types/scene-partner.types';
import { ActiveSessionBanner } from './active-session-banner.component';
import styles from './scene-partner-home.module.css';

export const ScenePartnerHome: React.FC<ScenePartnerHomeProps> = ({
    scenarios,
    isLoadingScenarios = false,
    isStarting = false,
    onStartPractice,
    onViewHistory,
    activeSession,
    onResumeActive,
    onEndActive,
    isEndingActive = false,
    isScenariosError = false,
    scenariosErrorMessage,
    onRetryScenarios,
}) => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const scenePartnerEnabled = publicSettings?.scenePartnerEnabled ?? true;
    const coachingModeEnabled = publicSettings?.coachingModeEnabled ?? true;
    const allowGenericSimulation = publicSettings?.allowGenericSimulation ?? true;
    const allowMatchBasedSimulation = publicSettings?.allowMatchBasedSimulation ?? true;
    const maxSessionDurationMinutes = publicSettings?.maxSessionDurationMinutes ?? 15;

    // Fetch accepted matches for Match-Based rehearsal
    const { data: connectionsResponse, isLoading: isLoadingConnections } = useGetConnectionsQuery(
        {
            role: 'BOTH',
            status: 'ACCEPTED',
            page: 1,
            limit: 20,
        },
        { skip: !scenePartnerEnabled || !allowMatchBasedSimulation },
    );

    const activeMatches = connectionsResponse?.data ?? [];

    const [selectedPartner, setSelectedPartner] = useState<SelectedPartnerState>({
        type: 'GENERIC',
        name: 'Generic Practice Partner',
    });

    const effectiveSelectedPartner: SelectedPartnerState | null = (() => {
        if (!allowGenericSimulation && !allowMatchBasedSimulation) {
            return null;
        }
        if (selectedPartner.type === 'GENERIC' && !allowGenericSimulation) {
            const firstMatch = activeMatches[0];
            return firstMatch
                ? { type: 'MATCH_BASED', targetUserId: firstMatch.partnerId, name: firstMatch.partnerName }
                : null;
        }
        if (selectedPartner.type === 'MATCH_BASED' && !allowMatchBasedSimulation) {
            return { type: 'GENERIC', name: 'Generic Practice Partner' };
        }
        return selectedPartner;
    })();

    const [userSelectedScenarioId, setUserSelectedScenarioId] = useState<string>(scenarios[0]?.id || '');
    const [hoveredScenarioId, setHoveredScenarioId] = useState<string | null>(null);
    const [isAllScenariosModalOpen, setIsAllScenariosModalOpen] = useState(false);
    const [customPrompt, setCustomPrompt] = useState<string>('');
    const [isCoachingEnabled, setIsCoachingEnabled] = useState<boolean>(true);

    const isCustomScenarioActive = customPrompt.trim().length > 0;
    const selectedScenarioId = isCustomScenarioActive ? '' : userSelectedScenarioId || scenarios[0]?.id || '';
    const activeCatalogScenario = scenarios.find((s) => s.id === selectedScenarioId);
    const activeScenarioTitle = isCustomScenarioActive
        ? 'Custom Scenario'
        : activeCatalogScenario?.title || (isLoadingScenarios ? 'Loading...' : 'Select a Scenario');

    const handleSelectGeneric = () => {
        setSelectedPartner({
            type: 'GENERIC',
            name: 'Generic Practice Partner',
        });
    };

    const handleSelectMatch = (partnerId: string, partnerName: string) => {
        setSelectedPartner({
            type: 'MATCH_BASED',
            targetUserId: partnerId,
            name: partnerName,
        });
    };

    const handleSelectPredefinedScenario = (scenarioId: string) => {
        setUserSelectedScenarioId(scenarioId);
        setCustomPrompt('');
    };

    const handleCustomPromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setCustomPrompt(val);
        if (val.trim().length > 0) {
            setUserSelectedScenarioId('');
        }
    };

    const handleStart = async () => {
        if (!scenePartnerEnabled || !effectiveSelectedPartner) return;
        const isCustom = customPrompt.trim().length > 0;
        if (!isCustom && !selectedScenarioId) return;

        await onStartPractice({
            scenarioId: isCustom ? undefined : selectedScenarioId,
            customPrompt: isCustom ? customPrompt.trim() : undefined,
            customTitle: isCustom ? 'Custom Scenario' : undefined,
            simulationType: effectiveSelectedPartner.type,
            targetUserId: effectiveSelectedPartner.targetUserId,
            partnerName: effectiveSelectedPartner.name,
            isCoachingEnabled: coachingModeEnabled ? isCoachingEnabled : false,
        });
    };

    return (
        <div className={styles.container}>
            <PageHeader
                title="Scene Partner"
                className={styles.pageHeader}
                badge={
                    <span className={styles.premiumBadge}>
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
                        </svg>
                        Premium
                    </span>
                }
                subtitle="Practice real conversations, build confidence, and prepare for meaningful connections."
            />

            {!scenePartnerEnabled ? (
                <div className={styles.hubCard}>
                    <div className={styles.emptyNotice}>
                        Scene Partner rehearsals are currently disabled by platform settings.
                    </div>
                    <div className={styles.actionsSection}>
                        <button type="button" className={styles.historyLink} onClick={onViewHistory}>
                            View Previous Sessions
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    {/* Active Ongoing Practice Banner (Home Page only) */}
                    {activeSession && (
                        <ActiveSessionBanner
                            session={activeSession}
                            onResume={onResumeActive || (() => {})}
                            onEnd={onEndActive || (() => {})}
                            isEnding={isEndingActive}
                        />
                    )}

                    {/* Main Hub Card */}
                    <motion.div
                        className={styles.hubCard}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: SILK_EASE }}
                    >
                        {/* Section 1: Choose Practice Partner */}
                        <section aria-labelledby="partner-heading" className={styles.sectionBlock}>
                            <div className={styles.sectionHeaderRow}>
                                <h2 id="partner-heading" className={styles.sectionTitle}>
                                    Choose Practice Partner
                                </h2>
                                {allowMatchBasedSimulation && (
                                    <button
                                        type="button"
                                        className={styles.mobileViewAllBtn}
                                        onClick={() => navigate(APP_ROUTES.APP.CONNECTIONS)}
                                    >
                                        View all matches
                                    </button>
                                )}
                            </div>

                            {!allowGenericSimulation && !allowMatchBasedSimulation && (
                                <div className={styles.emptyNotice}>
                                    All rehearsal simulation modes are currently paused by platform settings.
                                </div>
                            )}

                            {/* Practice Partners Grid (Generic AI Partner + Matches + View All) */}
                            {(allowGenericSimulation || allowMatchBasedSimulation) && (
                                <div
                                    className={styles.matchesCarousel}
                                    role="region"
                                    aria-label="Available Practice Partners"
                                >
                                    {allowGenericSimulation && (
                                        <motion.div
                                            className={`${styles.matchCard} ${effectiveSelectedPartner?.type === 'GENERIC' ? styles.matchCardSelected : ''}`}
                                            onClick={handleSelectGeneric}
                                            role="button"
                                            tabIndex={0}
                                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                                            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                                            transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: EXPO_EASE }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    handleSelectGeneric();
                                                }
                                            }}
                                        >
                                            {effectiveSelectedPartner?.type === 'GENERIC' && (
                                                <div className={styles.selectedCheckmarkBadge} aria-label="Selected">
                                                    <svg
                                                        width="10"
                                                        height="10"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        aria-hidden="true"
                                                    >
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                </div>
                                            )}

                                            <div className={styles.genericAiVisualBox} aria-hidden="true">
                                                <div className={styles.genericAiIconCircle}>
                                                    <svg
                                                        width="26"
                                                        height="26"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="1.9"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M12 4V2" />
                                                        <circle cx="12" cy="2" r="0.8" fill="currentColor" />
                                                        <rect x="4" y="6" width="16" height="12" rx="4.5" />
                                                        <path d="M2 11v2" />
                                                        <path d="M22 11v2" />
                                                        <circle
                                                            cx="9.2"
                                                            cy="11.5"
                                                            r="1"
                                                            fill="currentColor"
                                                            stroke="none"
                                                        />
                                                        <circle
                                                            cx="14.8"
                                                            cy="11.5"
                                                            r="1"
                                                            fill="currentColor"
                                                            stroke="none"
                                                        />
                                                        <path d="M9.5 14.75a3.8 3.8 0 0 0 5 0" />
                                                        <path d="M8 18v2.5l3-2.5" />
                                                    </svg>
                                                </div>
                                            </div>

                                            <div className={styles.matchMetaBlock}>
                                                <span className={styles.matchName}>Generic Partner</span>
                                                <div className={styles.compatibilityPill}>
                                                    <svg
                                                        width="8"
                                                        height="8"
                                                        viewBox="0 0 24 24"
                                                        fill="currentColor"
                                                        aria-hidden="true"
                                                    >
                                                        <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
                                                    </svg>
                                                    <span>AI Practice</span>
                                                </div>

                                                <div className={styles.insightsRow}>
                                                    <span className={styles.insightsHeader}>INSIGHTS</span>
                                                    <div className={styles.insightsTags}>
                                                        <span className={styles.insightChip}>Balanced</span>
                                                        <span className={styles.insightChip}>Adaptive</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {allowMatchBasedSimulation && (
                                        <>
                                            {isLoadingConnections ? (
                                                <div className={styles.loadingMatchesNotice}>Loading matches...</div>
                                            ) : activeMatches.length > 0 ? (
                                                activeMatches.map((match, idx) => {
                                                    const isSelected =
                                                        effectiveSelectedPartner?.type === 'MATCH_BASED' &&
                                                        effectiveSelectedPartner.targetUserId === match.partnerId;

                                                    return (
                                                        <motion.div
                                                            key={match.id}
                                                            className={`${styles.matchCard} ${isSelected ? styles.matchCardSelected : ''}`}
                                                            onClick={() =>
                                                                handleSelectMatch(match.partnerId, match.partnerName)
                                                            }
                                                            role="button"
                                                            tabIndex={0}
                                                            initial={
                                                                shouldReduceMotion
                                                                    ? { opacity: 1 }
                                                                    : { opacity: 0, y: 8 }
                                                            }
                                                            animate={{ opacity: 1, y: 0 }}
                                                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                                                            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                                                            transition={{
                                                                duration: shouldReduceMotion ? 0 : 0.25,
                                                                delay: shouldReduceMotion
                                                                    ? 0
                                                                    : Math.min(idx * 0.035, 0.2),
                                                                ease: EXPO_EASE,
                                                            }}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' || e.key === ' ') {
                                                                    e.preventDefault();
                                                                    handleSelectMatch(
                                                                        match.partnerId,
                                                                        match.partnerName,
                                                                    );
                                                                }
                                                            }}
                                                        >
                                                            {isSelected && (
                                                                <div
                                                                    className={styles.selectedCheckmarkBadge}
                                                                    aria-label="Selected"
                                                                >
                                                                    <svg
                                                                        width="10"
                                                                        height="10"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="3"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        aria-hidden="true"
                                                                    >
                                                                        <polyline points="20 6 9 17 4 12" />
                                                                    </svg>
                                                                </div>
                                                            )}

                                                            {/* 4-Photo Quadrant Grid */}
                                                            <div className={styles.photoGrid}>
                                                                <div className={styles.photoQuadrant}>
                                                                    {match.partnerPhotoUrl ? (
                                                                        <img
                                                                            src={match.partnerPhotoUrl}
                                                                            alt={match.partnerName}
                                                                            className={styles.photoImg}
                                                                        />
                                                                    ) : (
                                                                        <div className={styles.photoAvatarInitial}>
                                                                            {match.partnerName.charAt(0)}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div
                                                                    className={`${styles.photoQuadrant} ${styles.photoQuadrantTint1}`}
                                                                >
                                                                    <svg
                                                                        width="14"
                                                                        height="14"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="1.5"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    >
                                                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                                        <circle cx="12" cy="7" r="4" />
                                                                    </svg>
                                                                </div>
                                                                <div
                                                                    className={`${styles.photoQuadrant} ${styles.photoQuadrantTint2}`}
                                                                >
                                                                    <svg
                                                                        width="14"
                                                                        height="14"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="1.5"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    >
                                                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                                        <circle cx="12" cy="7" r="4" />
                                                                    </svg>
                                                                </div>
                                                                <div
                                                                    className={`${styles.photoQuadrant} ${styles.photoQuadrantTint3}`}
                                                                >
                                                                    <svg
                                                                        width="14"
                                                                        height="14"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="1.5"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    >
                                                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                                        <circle cx="12" cy="7" r="4" />
                                                                    </svg>
                                                                </div>
                                                            </div>

                                                            <div className={styles.matchMetaBlock}>
                                                                <span className={styles.matchName}>
                                                                    {match.partnerName}
                                                                </span>
                                                                <div className={styles.compatibilityPill}>
                                                                    <svg
                                                                        width="8"
                                                                        height="8"
                                                                        viewBox="0 0 24 24"
                                                                        fill="currentColor"
                                                                    >
                                                                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                                                    </svg>
                                                                    <span>92% Match</span>
                                                                </div>

                                                                <div className={styles.insightsRow}>
                                                                    <span className={styles.insightsHeader}>
                                                                        INSIGHTS
                                                                    </span>
                                                                    <div className={styles.insightsTags}>
                                                                        <span className={styles.insightChip}>
                                                                            Friendly
                                                                        </span>
                                                                        <span className={styles.insightChip}>
                                                                            Thoughtful
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    );
                                                })
                                            ) : (
                                                <div className={styles.emptyMatchesNotice}>
                                                    No connected matches yet. Rehearse with our Generic Practice
                                                    Partner!
                                                </div>
                                            )}

                                            {/* View all matches tile */}
                                            <motion.div
                                                className={styles.viewAllMatchesCard}
                                                onClick={() => navigate(APP_ROUTES.APP.CONNECTIONS)}
                                                role="button"
                                                tabIndex={0}
                                                whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                                                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        navigate(APP_ROUTES.APP.CONNECTIONS);
                                                    }
                                                }}
                                            >
                                                <div className={styles.viewAllIconCircle}>
                                                    <svg
                                                        width="18"
                                                        height="18"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                        <circle cx="12" cy="12" r="3" />
                                                    </svg>
                                                </div>
                                                <span className={styles.viewAllText}>View all matches</span>
                                            </motion.div>
                                        </>
                                    )}
                                </div>
                            )}
                        </section>

                        {/* Section 2: Choose A Scenario */}
                        <section aria-labelledby="scenario-heading" className={styles.sectionBlock}>
                            <h2 id="scenario-heading" className={styles.sectionTitle}>
                                Choose A Scenario
                            </h2>

                            {isScenariosError && (
                                <div className={styles.sectionErrorBanner} role="alert">
                                    <svg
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
                                        <circle cx="12" cy="12" r="10"></circle>
                                        <line x1="12" y1="8" x2="12" y2="12"></line>
                                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                    </svg>
                                    <span>
                                        {scenariosErrorMessage || 'Failed to load scenarios. Using standard templates.'}
                                    </span>
                                    {onRetryScenarios && (
                                        <button type="button" onClick={onRetryScenarios} className={styles.retryBtn}>
                                            Retry
                                        </button>
                                    )}
                                </div>
                            )}

                            <div className={styles.scenariosGrid} onMouseLeave={() => setHoveredScenarioId(null)}>
                                {isLoadingScenarios && scenarios.length === 0 ? (
                                    <div className={styles.loadingMatchesNotice}>Loading scenarios...</div>
                                ) : scenarios.length > 0 ? (
                                    <>
                                        {scenarios.map((scenario, idx) => {
                                            const isSelected =
                                                !isCustomScenarioActive && selectedScenarioId === scenario.id;
                                            const isHovered = hoveredScenarioId === scenario.id;
                                            const hasSelectedExtra =
                                                !isCustomScenarioActive &&
                                                scenarios.findIndex((s) => s.id === selectedScenarioId) >= 3;
                                            const isHiddenOnMobile = hasSelectedExtra
                                                ? idx === 2 || (idx >= 3 && !isSelected)
                                                : idx >= 3;

                                            return (
                                                <motion.button
                                                    key={scenario.id}
                                                    type="button"
                                                    className={`${styles.scenarioButton} ${isSelected ? styles.scenarioButtonSelected : ''} ${isHiddenOnMobile ? styles.scenarioButtonExtraMobile : ''}`}
                                                    onClick={() => handleSelectPredefinedScenario(scenario.id)}
                                                    onMouseEnter={() => setHoveredScenarioId(scenario.id)}
                                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                                    aria-pressed={isSelected}
                                                >
                                                    {isHovered && !isSelected && (
                                                        <motion.span
                                                            layoutId="scene-scenario-hover-pill"
                                                            className={styles.scenarioHoverPill}
                                                            transition={
                                                                shouldReduceMotion
                                                                    ? { duration: 0 }
                                                                    : { type: 'spring', stiffness: 360, damping: 32 }
                                                            }
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    {isSelected && (
                                                        <motion.span
                                                            layoutId="scene-scenario-active-pill"
                                                            className={styles.scenarioActivePill}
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
                                                    )}
                                                    <span className={styles.scenarioLabel}>{scenario.title}</span>
                                                </motion.button>
                                            );
                                        })}
                                        {scenarios.length > 3 && (
                                            <button
                                                type="button"
                                                className={styles.showAllScenariosBtn}
                                                onClick={() => setIsAllScenariosModalOpen(true)}
                                            >
                                                Show all scenarios
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <div className={styles.emptyNotice}>No scenarios available.</div>
                                )}
                            </div>

                            {/* Custom Scenario Textarea */}
                            <div
                                className={`${styles.customScenarioBox} ${isCustomScenarioActive ? styles.customScenarioBoxActive : ''}`}
                            >
                                <div className={styles.customScenarioHeader}>
                                    <span className={styles.customScenarioLabel}>Custom Scenario</span>
                                    <div className={styles.customScenarioMeta}>
                                        {isCustomScenarioActive && (
                                            <span className={styles.customActiveBadge}>Active</span>
                                        )}
                                        <span className={styles.customCharCount}>{customPrompt.length} / 500</span>
                                    </div>
                                </div>
                                <textarea
                                    className={styles.customScenarioTextarea}
                                    placeholder="Describe any conversation or topic you want to practice (e.g. asking for space, discussing values)..."
                                    value={customPrompt}
                                    onChange={handleCustomPromptChange}
                                    maxLength={500}
                                    rows={2}
                                    disabled={isStarting}
                                    aria-label="Custom Scenario"
                                />
                            </div>
                        </section>

                        {/* Section 3: Coaching Mode Toggle */}
                        {coachingModeEnabled && (
                            <section aria-labelledby="coaching-heading" className={styles.sectionBlock}>
                                <h2 id="coaching-heading" className={styles.sectionTitle}>
                                    Coaching Mode
                                </h2>
                                <div className={styles.coachingToggleRow}>
                                    <div className={styles.segmentedToggle} role="group" aria-label="Coaching Mode">
                                        <button
                                            type="button"
                                            className={`${styles.segmentedBtn} ${isCoachingEnabled ? styles.segmentedBtnActive : ''}`}
                                            onClick={() => setIsCoachingEnabled(true)}
                                            disabled={isStarting}
                                            aria-pressed={isCoachingEnabled}
                                        >
                                            {isCoachingEnabled && (
                                                <motion.span
                                                    layoutId="scene-coaching-pill"
                                                    className={styles.segmentedActivePill}
                                                    transition={
                                                        shouldReduceMotion
                                                            ? { duration: 0 }
                                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                                    }
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span className={styles.segmentedBtnLabel}>Coach ON</span>
                                        </button>
                                        <button
                                            type="button"
                                            className={`${styles.segmentedBtn} ${!isCoachingEnabled ? styles.segmentedBtnActive : ''}`}
                                            onClick={() => setIsCoachingEnabled(false)}
                                            disabled={isStarting}
                                            aria-pressed={!isCoachingEnabled}
                                        >
                                            {!isCoachingEnabled && (
                                                <motion.span
                                                    layoutId="scene-coaching-pill"
                                                    className={styles.segmentedActivePill}
                                                    transition={
                                                        shouldReduceMotion
                                                            ? { duration: 0 }
                                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                                    }
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span className={styles.segmentedBtnLabel}>Coach OFF</span>
                                        </button>
                                    </div>
                                </div>
                                <p className={styles.coachingDescription}>
                                    Get suggestions, conversation tips, and coaching feedback during your session.
                                </p>
                            </section>
                        )}

                        {/* Section 4: Ready Bar (Summary Strip) */}
                        <div className={styles.readyBar} aria-label="Session configuration summary">
                            <span className={styles.readyLabel}>Ready:</span>
                            <span className={styles.readyPill}>
                                <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                                <span>{effectiveSelectedPartner?.name || 'No partner mode available'}</span>
                            </span>
                            <span className={styles.readyPill}>
                                <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                                </svg>
                                <span>{activeScenarioTitle}</span>
                            </span>
                            {coachingModeEnabled && (
                                <span className={styles.readyPill}>
                                    <svg
                                        width="12"
                                        height="12"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                        <line x1="12" x2="12" y1="19" y2="22" />
                                    </svg>
                                    <span>Coach: {isCoachingEnabled ? 'ON' : 'OFF'}</span>
                                </span>
                            )}
                            <span className={styles.readyPill}>
                                <span>Max: {maxSessionDurationMinutes} min</span>
                            </span>
                        </div>

                        {/* Primary Actions */}
                        <div className={styles.actionsSection}>
                            <motion.button
                                type="button"
                                className={styles.startButton}
                                onClick={handleStart}
                                whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.015 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                                disabled={
                                    isStarting ||
                                    isLoadingScenarios ||
                                    !effectiveSelectedPartner ||
                                    (!isCustomScenarioActive && !selectedScenarioId)
                                }
                            >
                                {isStarting ? (
                                    <>
                                        <span className={styles.spinner} aria-hidden="true" />
                                        <span>Starting Practice Session...</span>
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
                                            <polygon points="5 3 19 12 5 21 5 3"></polygon>
                                        </svg>
                                        <span>Start Practice Session</span>
                                    </>
                                )}
                            </motion.button>

                            <button type="button" className={styles.historyLink} onClick={onViewHistory}>
                                View Previous Sessions
                            </button>
                        </div>
                    </motion.div>

                    <Modal
                        isOpen={isAllScenariosModalOpen}
                        onClose={() => setIsAllScenariosModalOpen(false)}
                        size="sm"
                        maxWidth={440}
                        ariaLabelledBy="all-scenarios-modal-title"
                    >
                        <div className={styles.scenariosModalBody}>
                            <h2 id="all-scenarios-modal-title" className={styles.scenariosModalTitle}>
                                Choose A Scenario
                            </h2>
                            <div className={styles.scenariosModalList}>
                                {scenarios.map((scenario) => {
                                    const isSelected = !isCustomScenarioActive && selectedScenarioId === scenario.id;
                                    return (
                                        <button
                                            key={scenario.id}
                                            type="button"
                                            className={`${styles.scenariosModalItem} ${isSelected ? styles.scenariosModalItemSelected : ''}`}
                                            onClick={() => {
                                                handleSelectPredefinedScenario(scenario.id);
                                                setIsAllScenariosModalOpen(false);
                                            }}
                                        >
                                            {isSelected && (
                                                <motion.span
                                                    layoutId="scene-modal-scenario-active"
                                                    className={styles.scenariosModalActiveBg}
                                                    transition={
                                                        shouldReduceMotion
                                                            ? { duration: 0 }
                                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                                    }
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span className={styles.scenariosModalItemLabel}>{scenario.title}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </Modal>
                </>
            )}
        </div>
    );
};
