import type React from 'react';

export interface DiscoveryRecommendationDto {
    id: string;
    displayName: string;
    customLabel?: string;
    age: number | null;
    city: string;
    state: string;
    country: string;
    distanceKm: number;
    matchScore: number;
    bio: string;
    primaryPhotoUrl: string | null;
}

export interface GetRecommendationsQuery {
    page?: number;
    limit?: number;
    isGlobal?: boolean;
}

export interface PassCandidatePayload {
    targetUserId: string;
}

export interface DiscoveryActionsProps {
    onPass: () => void;
    onReviewLater: () => void;
    onShortlist: () => void;
    onConnect: () => void;
    onOpenPriorityIntro: () => void;
    disabled?: boolean;
}

export interface DiscoveryCardProps {
    profile: DiscoveryRecommendationDto;
    children?: React.ReactNode;
}

export interface DiscoveryEmptyProps {
    onRefresh?: () => void;
    onOpenFilters?: () => void;
    onResetFilters?: () => void;
    isRefreshing?: boolean;
    isFilterActive?: boolean;
}

export interface DiscoveryFilterDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    currentFilters: {
        isGlobal?: boolean;
    };
    onApplyFilters: (filters: { isGlobal?: boolean }) => void;
}

export interface PriorityIntroModalProps {
    isOpen: boolean;
    recipientName: string;
    recipientPhotoUrl: string | null;
    onClose: () => void;
    onConfirm: (message: string) => void;
    isSubmitting?: boolean;
    availableCredits?: number;
    isCreditLoading?: boolean;
    onBuyCredits?: () => void;
}

export type SwipeDirection = 'left' | 'right';

export type ExitDirection = 'left' | 'right' | 'up';

export interface SwipeableDiscoveryCardProps {
    profile: DiscoveryRecommendationDto;
    isDragDisabled?: boolean;
    exitDirection?: ExitDirection;
    onSwipeLeft: () => Promise<void> | void;
    onSwipeRight: () => Promise<void> | void;
    children?: React.ReactNode;
}