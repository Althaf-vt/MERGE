import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { useNavigate } from 'react-router-dom';
import { useTabNavigation } from '../hooks/use-tab-navigation.hook';
import { useActiveConnections } from '../hooks/use-active-connections.hook';
import { usePendingConnections } from '../hooks/use-pending-connections.hook';
import { usePrivateList } from '../hooks/use-private-list.hook';
import { ConnectionsTabsHeader } from '../components/connections-tabs-header.component';
import { ConnectionsEmptyState } from '../components/connections-empty-state.component';
import { ConnectionsPagination } from '../components/connections-pagination.component';
import { ConnectionCard } from '../components/connection-card.component';
import { RevokeMatchModal } from '../components/revoke-match-modal.component';
import { CancelRequestModal } from '../components/cancel-request-modal.component';
import { RemoveSavedModal } from '../components/remove-saved-modal.component';
import { PendingSubfilter } from '../components/pending-subfilter.component';
import { PendingCard } from '../components/pending-card.component';
import { PrivateListCard } from '../components/private-list-card.component';
import { PriorityIntroModal } from '../components/priority-intro-modal.component';
import { useGetUserCreditBalanceQuery } from '../../billing';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { PRIORITY_INTRO_LIMITS } from '../constants/connections.constants';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import styles from './connections.module.css';
import type {
    ActiveTabSectionProps,
    PendingTabSectionProps,
    ReviewLaterTabSectionProps,
    ShortlistTabSectionProps,
} from '../types/connections.types';

// Shimmering Skeleton Loader Grid
const SkeletonGrid: React.FC = () => (
    <div className={styles.cardsGrid} aria-label="Loading profiles">
        {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={`skeleton-${i}`} className={styles.skeletonCard}>
                <div className={styles.skeletonMedia} />
                <div className={styles.skeletonBody}>
                    <div className={styles.skeletonLineTitle} />
                    <div className={styles.skeletonLineSub} />
                    <div className={styles.skeletonButton} />
                </div>
            </div>
        ))}
    </div>
);

export const ConnectionsPage: React.FC = () => {
    const navigate = useNavigate();
    const { activeTab, setActiveTab, isActive, isPending, isShortlisted, isReviewLater } = useTabNavigation();

    // Data hooks for tab counts and content
    const activeHook = useActiveConnections();
    const pendingHook = usePendingConnections();
    const shortlistHook = usePrivateList('SHORTLIST');
    const reviewLaterHook = usePrivateList('REVIEW_LATER');

    // Credit balance hook for Priority Intro entitlement
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const canPurchaseCredits = priorityCreditsEnabled && allowCreditPurchases;
    const priorityIntroCreditCost = publicSettings?.priorityIntroCreditCost ?? PRIORITY_INTRO_LIMITS.CREDIT_COST;

    const { data: balanceResponse, isLoading: isCreditLoading } = useGetUserCreditBalanceQuery(undefined, {
        skip: !priorityCreditsEnabled,
    });
    const availableCredits = balanceResponse?.data?.balance ?? 0;
    const handleBuyCredits = () => navigate(APP_ROUTES.PROFILE.BILLING);

    const counts = {
        active: activeHook.total,
        pending: pendingHook.total,
        shortlisted: shortlistHook.total,
        reviewLater: reviewLaterHook.total,
    };

    const shouldReduceMotion = useReducedMotion();

    return (
        <div className={styles.pageContainer}>
            <div className={styles.contentWrapper}>
                <PageHeader
                    title="Connections"
                    subtitle="Manage your active matches, pending connection requests, and saved profiles."
                />

                <ConnectionsTabsHeader activeTab={activeTab} onSelectTab={setActiveTab} counts={counts} />

                <main className={styles.tabContentStage} id={`tabpanel-${activeTab.toLowerCase()}`} role="tabpanel">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                        >
                            {isActive && <ActiveTabSection hook={activeHook} />}

                            {isPending && <PendingTabSection hook={pendingHook} />}

                            {isShortlisted && (
                                <ShortlistTabSection
                                    hook={shortlistHook}
                                    availableCredits={availableCredits}
                                    isCreditLoading={isCreditLoading}
                                    priorityCreditsEnabled={priorityCreditsEnabled}
                                    canPurchaseCredits={canPurchaseCredits}
                                    priorityIntroCreditCost={priorityIntroCreditCost}
                                    onBuyCredits={canPurchaseCredits ? handleBuyCredits : undefined}
                                />
                            )}

                            {isReviewLater && (
                                <ReviewLaterTabSection
                                    hook={reviewLaterHook}
                                    availableCredits={availableCredits}
                                    isCreditLoading={isCreditLoading}
                                    priorityCreditsEnabled={priorityCreditsEnabled}
                                    canPurchaseCredits={canPurchaseCredits}
                                    priorityIntroCreditCost={priorityIntroCreditCost}
                                    onBuyCredits={canPurchaseCredits ? handleBuyCredits : undefined}
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>
        </div>
    );
};

// 1. Active Matches Tab Section
const ActiveTabSection: React.FC<ActiveTabSectionProps> = ({ hook }) => {
    const [selectedRevoke, setSelectedRevoke] = useState<{ id: string; name: string } | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const handleMessage = (partnerId: string, partnerName: string) => {
        console.log(`Initiating chat conversation with partner: ${partnerName} (${partnerId})`);
    };

    const handleOpenRevoke = (connectionId: string, partnerName: string) => {
        setSelectedRevoke({ id: connectionId, name: partnerName });
    };

    const handleConfirmRevoke = async () => {
        if (!selectedRevoke) return;
        try {
            await hook.revokeMatch(selectedRevoke.id);
            setSelectedRevoke(null);
        } catch (err: unknown) {
            console.error('Failed to revoke match:', getErrorMessage(err, 'Failed to revoke match.'));
        }
    };

    if (hook.isLoading) {
        return <SkeletonGrid />;
    }

    if (hook.connections.length === 0) {
        return <ConnectionsEmptyState tab="ACTIVE" />;
    }

    return (
        <div>
            <div className={styles.cardsGrid}>
                {hook.connections.map((conn, idx) => (
                    <motion.div
                        key={conn.id}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: shouldReduceMotion ? 0 : 0.34,
                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.045, 0.27),
                            ease: EXPO_EASE,
                        }}
                    >
                        <ConnectionCard connection={conn} onMessage={handleMessage} onRevoke={handleOpenRevoke} />
                    </motion.div>
                ))}
            </div>

            <ConnectionsPagination
                page={hook.page}
                totalPages={hook.totalPages}
                onPageChange={hook.setPage}
                hasNextPage={hook.hasNextPage}
                hasPreviousPage={hook.hasPreviousPage}
            />

            <RevokeMatchModal
                isOpen={Boolean(selectedRevoke)}
                partnerName={selectedRevoke?.name || ''}
                isRevoking={hook.isRevoking}
                onConfirm={handleConfirmRevoke}
                onClose={() => setSelectedRevoke(null)}
            />
        </div>
    );
};

// 2. Pending Requests Tab Section
const PendingTabSection: React.FC<PendingTabSectionProps> = ({ hook }) => {
    const [activeActionId, setActiveActionId] = useState<string | null>(null);
    const [selectedCancel, setSelectedCancel] = useState<{ id: string; name: string } | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const handleAccept = async (connectionId: string) => {
        setActiveActionId(connectionId);
        try {
            await hook.actions.accept(connectionId);
        } catch (err: unknown) {
            console.error('Failed to accept request:', getErrorMessage(err, 'Failed to accept request.'));
        } finally {
            setActiveActionId(null);
        }
    };

    const handleDecline = async (connectionId: string) => {
        setActiveActionId(connectionId);
        try {
            await hook.actions.decline(connectionId);
        } catch (err: unknown) {
            console.error('Failed to decline request:', getErrorMessage(err, 'Failed to decline request.'));
        } finally {
            setActiveActionId(null);
        }
    };

    const handleOpenCancel = (connectionId: string) => {
        const target = hook.requests.find((r) => r.id === connectionId);
        setSelectedCancel({ id: connectionId, name: target?.partnerName || 'this member' });
    };

    const handleConfirmCancel = async () => {
        if (!selectedCancel) return;
        setActiveActionId(selectedCancel.id);
        try {
            await hook.actions.cancel(selectedCancel.id);
            setSelectedCancel(null);
        } catch (err: unknown) {
            console.error('Failed to cancel request:', getErrorMessage(err, 'Failed to cancel request.'));
        } finally {
            setActiveActionId(null);
        }
    };

    const getEmptyStateContent = () => {
        if (hook.filter === 'RECEIVED') {
            return {
                title: 'No Received Requests',
                description:
                    'You have responded to all incoming requests. When another member expresses interest, they will appear here.',
            };
        }
        if (hook.filter === 'SENT') {
            return {
                title: 'No Outbound Requests',
                description:
                    "You haven't sent any requests that are pending. Browse Discovery to find someone interesting and reach out.",
            };
        }
        return undefined;
    };

    const customEmpty = getEmptyStateContent();

    return (
        <div>
            <PendingSubfilter currentFilter={hook.filter} onFilterChange={hook.setFilter} />

            {hook.isLoading ? (
                <SkeletonGrid />
            ) : hook.requests.length === 0 ? (
                <ConnectionsEmptyState
                    tab="PENDING"
                    customTitle={customEmpty?.title}
                    customDescription={customEmpty?.description}
                />
            ) : (
                <>
                    <div className={styles.cardsGrid}>
                        {hook.requests.map((request, idx) => (
                            <motion.div
                                key={request.id}
                                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: shouldReduceMotion ? 0 : 0.34,
                                    delay: shouldReduceMotion ? 0 : Math.min(idx * 0.045, 0.27),
                                    ease: EXPO_EASE,
                                }}
                            >
                                <PendingCard
                                    request={request}
                                    onAccept={handleAccept}
                                    onDecline={handleDecline}
                                    onCancel={handleOpenCancel}
                                    isAccepting={activeActionId === request.id && hook.actionLoading.isAccepting}
                                    isDeclining={activeActionId === request.id && hook.actionLoading.isDeclining}
                                    isCancelling={activeActionId === request.id && hook.actionLoading.isCancelling}
                                />
                            </motion.div>
                        ))}
                    </div>

                    <ConnectionsPagination
                        page={hook.page}
                        totalPages={hook.totalPages}
                        onPageChange={hook.setPage}
                        hasNextPage={hook.hasNextPage}
                        hasPreviousPage={hook.hasPreviousPage}
                    />
                </>
            )}

            <CancelRequestModal
                isOpen={Boolean(selectedCancel)}
                partnerName={selectedCancel?.name || ''}
                isCancelling={Boolean(selectedCancel) && hook.actionLoading.isCancelling}
                onConfirm={handleConfirmCancel}
                onClose={() => setSelectedCancel(null)}
            />
        </div>
    );
};

// 3. Shortlisted Profiles Tab Section
const ShortlistTabSection: React.FC<ShortlistTabSectionProps> = ({
    hook,
    availableCredits,
    isCreditLoading,
    priorityCreditsEnabled = true,
    canPurchaseCredits = true,
    priorityIntroCreditCost = PRIORITY_INTRO_LIMITS.CREDIT_COST,
    onBuyCredits,
}) => {
    const [actionState, setActionState] = useState<{ id: string; type: 'CONNECT' | 'MOVE' | 'REMOVE' } | null>(null);
    const [priorityTarget, setPriorityTarget] = useState<{ id: string; name: string } | null>(null);
    const [removeTarget, setRemoveTarget] = useState<{ id: string; name: string } | null>(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!priorityCreditsEnabled && priorityTarget) {
            setPriorityTarget(null);
        }
    }, [priorityCreditsEnabled, priorityTarget]);

    const handleConnect = async (targetUserId: string) => {
        setActionState({ id: targetUserId, type: 'CONNECT' });
        try {
            await hook.actions.sendRequest(targetUserId);
        } catch (err: unknown) {
            console.error(
                'Failed to send connection request:',
                getErrorMessage(err, 'Failed to send connection request.'),
            );
        } finally {
            setActionState(null);
        }
    };

    const handleMove = async (targetUserId: string, targetType: 'SHORTLIST' | 'REVIEW_LATER') => {
        setActionState({ id: targetUserId, type: 'MOVE' });
        try {
            await hook.actions.move(targetUserId, targetType);
        } catch (err: unknown) {
            console.error('Failed to move profile:', getErrorMessage(err, 'Failed to move profile.'));
        } finally {
            setActionState(null);
        }
    };

    const handleOpenRemove = (targetUserId: string) => {
        const target = hook.items.find((item) => item.targetUserId === targetUserId);
        setRemoveTarget({ id: targetUserId, name: target?.targetName || 'this profile' });
    };

    const handleConfirmRemove = async () => {
        if (!removeTarget) return;
        setActionState({ id: removeTarget.id, type: 'REMOVE' });
        try {
            await hook.actions.remove(removeTarget.id);
            setRemoveTarget(null);
        } catch (err: unknown) {
            console.error(
                'Failed to remove profile from shortlist:',
                getErrorMessage(err, 'Failed to remove profile from shortlist.'),
            );
        } finally {
            setActionState(null);
        }
    };

    const handleOpenPriorityIntro = (targetUserId: string, targetName: string) => {
        if (!priorityCreditsEnabled) return;
        setPriorityTarget({ id: targetUserId, name: targetName });
    };

    const handleConfirmPriorityIntro = async (message: string) => {
        if (!priorityCreditsEnabled || !priorityTarget) return;
        try {
            await hook.actions.sendPriorityIntro(priorityTarget.id, message);
            setPriorityTarget(null);
        } catch (err: unknown) {
            console.error('Failed to send priority intro:', getErrorMessage(err, 'Failed to send priority intro.'));
        }
    };

    if (hook.isLoading) {
        return <SkeletonGrid />;
    }

    if (hook.items.length === 0) {
        return <ConnectionsEmptyState tab="SHORTLISTED" />;
    }

    return (
        <div>
            <div className={styles.cardsGrid}>
                {hook.items.map((item, idx) => (
                    <motion.div
                        key={item.id}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: shouldReduceMotion ? 0 : 0.34,
                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.045, 0.27),
                            ease: EXPO_EASE,
                        }}
                    >
                        <PrivateListCard
                            item={item}
                            onConnect={handleConnect}
                            onPriorityIntro={handleOpenPriorityIntro}
                            onMove={handleMove}
                            onRemove={handleOpenRemove}
                            showPriorityIntro={priorityCreditsEnabled}
                            priorityIntroCreditCost={priorityIntroCreditCost}
                            isConnecting={
                                actionState?.id === item.targetUserId &&
                                actionState?.type === 'CONNECT' &&
                                hook.actionLoading.isSendingRequest
                            }
                            isMoving={
                                actionState?.id === item.targetUserId &&
                                actionState?.type === 'MOVE' &&
                                hook.actionLoading.isAdding
                            }
                            isRemoving={
                                actionState?.id === item.targetUserId &&
                                actionState?.type === 'REMOVE' &&
                                hook.actionLoading.isRemoving
                            }
                        />
                    </motion.div>
                ))}
            </div>

            <ConnectionsPagination
                page={hook.page}
                totalPages={hook.totalPages}
                onPageChange={hook.setPage}
                hasNextPage={hook.hasNextPage}
                hasPreviousPage={hook.hasPreviousPage}
            />

            <PriorityIntroModal
                isOpen={Boolean(priorityTarget) && priorityCreditsEnabled}
                recipientName={priorityTarget?.name || ''}
                isSubmitting={hook.actionLoading.isSendingIntro}
                onConfirm={handleConfirmPriorityIntro}
                onClose={() => setPriorityTarget(null)}
                availableCredits={availableCredits}
                isCreditLoading={isCreditLoading}
                creditCost={priorityIntroCreditCost}
                canBuyCredits={canPurchaseCredits}
                onBuyCredits={canPurchaseCredits ? onBuyCredits : undefined}
            />

            <RemoveSavedModal
                isOpen={Boolean(removeTarget)}
                partnerName={removeTarget?.name || ''}
                listType="SHORTLIST"
                isRemoving={Boolean(removeTarget) && hook.actionLoading.isRemoving}
                onConfirm={handleConfirmRemove}
                onClose={() => setRemoveTarget(null)}
            />
        </div>
    );
};

// 4. Review Later Tab Section
const ReviewLaterTabSection: React.FC<ReviewLaterTabSectionProps> = ({
    hook,
    availableCredits,
    isCreditLoading,
    priorityCreditsEnabled = true,
    canPurchaseCredits = true,
    priorityIntroCreditCost = PRIORITY_INTRO_LIMITS.CREDIT_COST,
    onBuyCredits,
}) => {
    const [actionState, setActionState] = useState<{ id: string; type: 'CONNECT' | 'MOVE' | 'REMOVE' } | null>(null);
    const [priorityTarget, setPriorityTarget] = useState<{ id: string; name: string } | null>(null);
    const [removeTarget, setRemoveTarget] = useState<{ id: string; name: string } | null>(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!priorityCreditsEnabled && priorityTarget) {
            setPriorityTarget(null);
        }
    }, [priorityCreditsEnabled, priorityTarget]);

    const handleConnect = async (targetUserId: string) => {
        setActionState({ id: targetUserId, type: 'CONNECT' });
        try {
            await hook.actions.sendRequest(targetUserId);
        } catch (err: unknown) {
            console.error(
                'Failed to send connection request:',
                getErrorMessage(err, 'Failed to send connection request.'),
            );
        } finally {
            setActionState(null);
        }
    };

    const handleMove = async (targetUserId: string, targetType: 'SHORTLIST' | 'REVIEW_LATER') => {
        setActionState({ id: targetUserId, type: 'MOVE' });
        try {
            await hook.actions.move(targetUserId, targetType);
        } catch (err: unknown) {
            console.error('Failed to move profile:', getErrorMessage(err, 'Failed to move profile.'));
        } finally {
            setActionState(null);
        }
    };

    const handleOpenRemove = (targetUserId: string) => {
        const target = hook.items.find((item) => item.targetUserId === targetUserId);
        setRemoveTarget({ id: targetUserId, name: target?.targetName || 'this profile' });
    };

    const handleConfirmRemove = async () => {
        if (!removeTarget) return;
        setActionState({ id: removeTarget.id, type: 'REMOVE' });
        try {
            await hook.actions.remove(removeTarget.id);
            setRemoveTarget(null);
        } catch (err: unknown) {
            console.error(
                'Failed to remove profile from review later:',
                getErrorMessage(err, 'Failed to remove profile from review later.'),
            );
        } finally {
            setActionState(null);
        }
    };

    const handleOpenPriorityIntro = (targetUserId: string, targetName: string) => {
        if (!priorityCreditsEnabled) return;
        setPriorityTarget({ id: targetUserId, name: targetName });
    };

    const handleConfirmPriorityIntro = async (message: string) => {
        if (!priorityCreditsEnabled || !priorityTarget) return;
        try {
            await hook.actions.sendPriorityIntro(priorityTarget.id, message);
            setPriorityTarget(null);
        } catch (err: unknown) {
            console.error('Failed to send priority intro:', getErrorMessage(err, 'Failed to send priority intro.'));
        }
    };

    if (hook.isLoading) {
        return <SkeletonGrid />;
    }

    if (hook.items.length === 0) {
        return <ConnectionsEmptyState tab="REVIEW_LATER" />;
    }

    return (
        <div>
            <div className={styles.cardsGrid}>
                {hook.items.map((item, idx) => (
                    <motion.div
                        key={item.id}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: shouldReduceMotion ? 0 : 0.34,
                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.045, 0.27),
                            ease: EXPO_EASE,
                        }}
                    >
                        <PrivateListCard
                            item={item}
                            onConnect={handleConnect}
                            onPriorityIntro={handleOpenPriorityIntro}
                            onMove={handleMove}
                            onRemove={handleOpenRemove}
                            showPriorityIntro={priorityCreditsEnabled}
                            priorityIntroCreditCost={priorityIntroCreditCost}
                            isConnecting={
                                actionState?.id === item.targetUserId &&
                                actionState?.type === 'CONNECT' &&
                                hook.actionLoading.isSendingRequest
                            }
                            isMoving={
                                actionState?.id === item.targetUserId &&
                                actionState?.type === 'MOVE' &&
                                hook.actionLoading.isAdding
                            }
                            isRemoving={
                                actionState?.id === item.targetUserId &&
                                actionState?.type === 'REMOVE' &&
                                hook.actionLoading.isRemoving
                            }
                        />
                    </motion.div>
                ))}
            </div>

            <ConnectionsPagination
                page={hook.page}
                totalPages={hook.totalPages}
                onPageChange={hook.setPage}
                hasNextPage={hook.hasNextPage}
                hasPreviousPage={hook.hasPreviousPage}
            />

            <PriorityIntroModal
                isOpen={Boolean(priorityTarget) && priorityCreditsEnabled}
                recipientName={priorityTarget?.name || ''}
                isSubmitting={hook.actionLoading.isSendingIntro}
                onConfirm={handleConfirmPriorityIntro}
                onClose={() => setPriorityTarget(null)}
                availableCredits={availableCredits}
                isCreditLoading={isCreditLoading}
                creditCost={priorityIntroCreditCost}
                canBuyCredits={canPurchaseCredits}
                onBuyCredits={canPurchaseCredits ? onBuyCredits : undefined}
            />

            <RemoveSavedModal
                isOpen={Boolean(removeTarget)}
                partnerName={removeTarget?.name || ''}
                listType="REVIEW_LATER"
                isRemoving={Boolean(removeTarget) && hook.actionLoading.isRemoving}
                onConfirm={handleConfirmRemove}
                onClose={() => setRemoveTarget(null)}
            />
        </div>
    );
};
