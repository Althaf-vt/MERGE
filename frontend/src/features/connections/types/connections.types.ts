import type {
    ConnectionResponseDto,
    ConnectionsTab,
    PendingDirectionFilter,
    PrivateListResponseDto,
    PrivateListType,
} from '../../../shared/types/connections.types';
import type { useActiveConnections } from '../hooks/use-active-connections.hook';
import type { usePendingConnections } from '../hooks/use-pending-connections.hook';
import type { usePrivateList } from '../hooks/use-private-list.hook';

export interface TabCounts {
    active?: number;
    pending?: number;
    shortlisted?: number;
    reviewLater?: number;
}

export interface ConnectionCardProps {
    connection: ConnectionResponseDto;
    onMessage: (partnerId: string, partnerName: string) => void;
    onRevoke: (connectionId: string, partnerName: string) => void;
    onViewProfile?: (partnerId: string) => void;
    disabled?: boolean;
}

export interface ConnectionsEmptyStateProps {
    tab: ConnectionsTab;
    customTitle?: string;
    customDescription?: string;
    onAction?: () => void;
}

export interface ConnectionsPaginationProps {
    page: number;
    totalPages: number;
    onPageChange: (newPage: number) => void;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface ConnectionsTabsHeaderProps {
    activeTab: ConnectionsTab;
    onSelectTab: (tab: ConnectionsTab) => void;
    counts?: TabCounts;
}

export interface PendingCardProps {
    request: ConnectionResponseDto;
    onAccept: (connectionId: string) => void;
    onDecline: (connectionId: string) => void;
    onCancel: (connectionId: string) => void;
    onViewProfile?: (partnerId: string) => void;
    isAccepting?: boolean;
    isDeclining?: boolean;
    isCancelling?: boolean;
    disabled?: boolean;
}

export interface PendingSubfilterProps {
    currentFilter: PendingDirectionFilter;
    onFilterChange: (filter: PendingDirectionFilter) => void;
    counts?: {
        all?: number;
        received?: number;
        sent?: number;
    };
    disabled?: boolean;
}

export interface PriorityIntroModalProps {
    isOpen: boolean;
    recipientName: string;
    recipientPhotoUrl?: string | null;
    isSubmitting?: boolean;
    onClose: () => void;
    onConfirm: (message: string) => void;
    availableCredits?: number;
    isCreditLoading?: boolean;
    creditCost?: number;
    canBuyCredits?: boolean;
    onBuyCredits?: () => void;
}

export interface PrivateListCardProps {
    item: PrivateListResponseDto;
    onConnect: (targetUserId: string) => void;
    onPriorityIntro: (targetUserId: string, targetName: string) => void;
    onMove: (targetUserId: string, targetType: PrivateListType) => void;
    onRemove: (targetUserId: string) => void;
    onViewProfile?: (targetUserId: string) => void;
    showPriorityIntro?: boolean;
    priorityIntroCreditCost?: number;
    isConnecting?: boolean;
    isMoving?: boolean;
    isRemoving?: boolean;
    disabled?: boolean;
}

export interface RevokeMatchModalProps {
    isOpen: boolean;
    partnerName: string;
    isRevoking: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export interface ActiveTabSectionProps {
    hook: ReturnType<typeof useActiveConnections>;
}

export interface PendingTabSectionProps {
    hook: ReturnType<typeof usePendingConnections>;
}

export interface ShortlistTabSectionProps {
    hook: ReturnType<typeof usePrivateList>;
    availableCredits?: number;
    isCreditLoading?: boolean;
    priorityCreditsEnabled?: boolean;
    canPurchaseCredits?: boolean;
    priorityIntroCreditCost?: number;
    onBuyCredits?: () => void;
}

export interface ReviewLaterTabSectionProps {
    hook: ReturnType<typeof usePrivateList>;
    availableCredits?: number;
    isCreditLoading?: boolean;
    priorityCreditsEnabled?: boolean;
    canPurchaseCredits?: boolean;
    priorityIntroCreditCost?: number;
    onBuyCredits?: () => void;
}
