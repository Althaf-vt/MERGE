import type React from 'react';

export type SceneSessionStatus = 'INITIALIZING' | 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED';

export type SimulationType = 'MATCH_BASED' | 'GENERIC';

export type SceneSpeakerRole = 'USER' | 'SIMULATION';

export type ScenarioCategory =
    'FIRST_MESSAGE' | 'ASKING_OUT' | 'RELATIONSHIP_GOALS' | 'LIFE_LOGISTICS' | 'ADOPTION' | 'IMMIGRATION' | 'CUSTOM';

export interface CoachNoteDto {
    observation: string;
    tone: string;
    pacing: string;
    nextTip: string;
}

export interface SceneTurnDto {
    role: SceneSpeakerRole;
    content: string;
    coachNote: CoachNoteDto | null;
    timestamp: string;
}

export interface SceneSessionSummaryDto {
    summary: string;
    thingsToNote: string[];
    takeaways: string[];
    coachingNotes: string;
    communicationScore?: number;
}

export interface SceneSessionDto {
    id: string;
    userId: string;
    simulationType: SimulationType;
    scenarioId: string;
    scenarioTitle: string;
    scenarioCategory: ScenarioCategory;
    scenarioPromptContext?: string | null;
    targetUserId: string | null;
    isCoachingEnabled: boolean;
    status: SceneSessionStatus;
    transcript: SceneTurnDto[];
    turnCount: number;
    summary: SceneSessionSummaryDto | null;
    maxDurationMinutes: number;
    pausedAt: string | null;
    totalPausedMs: number;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedSceneSessionsDto {
    data: SceneSessionDto[];
    total: number;
}

export interface ScenarioDto {
    id: string;
    title: string;
    description: string;
    category: ScenarioCategory;
    promptContext: string;
    isCustom: boolean;
    creatorUserId?: string | null;
    createdAt?: string;
}

export interface StartSceneSessionPayload {
    scenarioId?: string;
    simulationType: SimulationType;
    targetUserId?: string;
    customPrompt?: string;
    customTitle?: string;
    isCoachingEnabled?: boolean;
}

export interface UpdateCoachingModePayload {
    sessionId: string;
    isCoachingEnabled: boolean;
}

export interface SendSceneTurnPayload {
    sessionId: string;
    content: string;
}

export interface SessionActionPayload {
    sessionId: string;
}

export interface GetScenariosQuery {
    category?: ScenarioCategory;
}

export interface GetSceneHistoryQuery {
    limit?: number;
    skip?: number;
}

export interface ActiveSessionBannerProps {
    session: SceneSessionDto;
    onResume: () => void;
    onEnd: () => void;
    isEnding?: boolean;
}

export interface CoachNoteCardProps {
    coachNote: CoachNoteDto;
}

export interface ScenarioCardProps {
    scenario: ScenarioDto;
    onStartPractice: (scenario: ScenarioDto) => void;
    isStarting?: boolean;
}

export interface ScenarioCategoryTabsProps {
    activeCategory: ScenarioCategory | 'ALL';
    onSelectCategory: (category: ScenarioCategory | 'ALL') => void;
}

export interface SelectedPartnerState {
    type: SimulationType;
    targetUserId?: string;
    name: string;
}

export interface ScenePartnerHomeProps {
    scenarios: ScenarioDto[];
    isLoadingScenarios?: boolean;
    isStarting?: boolean;
    onStartPractice: (payload: {
        scenarioId?: string;
        simulationType: SimulationType;
        targetUserId?: string;
        partnerName: string;
        customPrompt?: string;
        customTitle?: string;
        isCoachingEnabled?: boolean;
    }) => Promise<void>;
    onViewHistory: () => void;
    activeSession?: SceneSessionDto | null;
    onResumeActive?: () => void;
    onEndActive?: () => void;
    isEndingActive?: boolean;
    isScenariosError?: boolean;
    scenariosErrorMessage?: string;
    onRetryScenarios?: () => void;
}

export interface SessionHistoryListProps {
    sessions: SceneSessionDto[];
    total: number;
    page: number;
    totalPages: number;
    onPageChange: (newPage: number) => void;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    isLoading: boolean;
    onViewSummary: (session: SceneSessionDto) => void;
    onPracticeAgain?: (session: SceneSessionDto) => void;
    onContinueSession?: (session: SceneSessionDto) => void;
    onStartNewSession?: () => void;
    onBack?: () => void;
    onDeleteSession?: (sessionId: string) => Promise<void> | void;
    deletingSessionId?: string | null;
    isError?: boolean;
    errorMessage?: string;
    onRetry?: () => void;
}

export type SessionHistoryFilterTab = 'ALL' | 'COMPLETED' | 'IN_PROGRESS' | 'HIGH_SCORE' | 'RECENT';

export type SessionHistorySortOrder = 'NEWEST' | 'OLDEST' | 'SCORE';

export interface SessionSummaryModalProps {
    isOpen: boolean;
    onClose: () => void;
    session: SceneSessionDto | null;
    onPracticeAgain?: (session: SceneSessionDto) => void;
    onTryNewScenario?: () => void;
    onReturnToMatches?: () => void;
}

export interface SimulationChatProps {
    session: SceneSessionDto;
    onSendMessage: (content: string) => Promise<boolean | void> | void;
    onPause: () => void;
    onResume: () => void;
    onEnd: () => void;
    onRestart?: () => void;
    onBack?: () => void;
    onDismissEnding?: () => void;
    onToggleCoaching?: (enabled: boolean) => Promise<void> | void;
    isUpdatingCoaching?: boolean;
    isSendingTurn?: boolean;
    isPausing?: boolean;
    isResuming?: boolean;
    isEnding?: boolean;
    formattedTime?: string;
    partnerName?: string;
    isTimerExpired?: boolean;
}

export interface InlineCoachCardProps {
    variant: 'observation' | 'recommendation';
    title: string;
    icon: React.ReactNode;
    content: string;
}

export interface EndingStageConfig {
    stageLabel: string;
    title: string;
    subtitle: string;
    progressPercent: number;
    tip: string;
    steps: {
        label: string;
        state: 'active' | 'completed' | 'waiting';
    }[];
    icon: React.ReactNode;
}
