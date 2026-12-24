import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE, ScrollReveal } from '../../../shared/components/motion';
import { useAppDispatch } from '../../../app/hooks';
import {
    evictCandidateFromDiscoveryCache,
    useGetCandidateProfileQuery,
    usePassCandidateMutation,
} from '../api/discovery.api';
import {
    useAddToPrivateListMutation,
    useSendConnectionRequestMutation,
    useSendPriorityIntroMutation,
} from '../../../shared/api/connections.api';
import { useBlockUserMutation } from '../../profile/api/profile.api';
import { useGetUserCreditBalanceQuery } from '../../billing';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import {
    DISCOVERY_PROFILE_SECTION_TITLES,
    PRIORITY_INTRO_CONSTANTS,
    formatDiscoveryEnumLabel,
    formatHeightDisplay,
} from '../constants/discovery.constants';
import type {
    BlockCandidateReason,
    CandidateCompletedAction,
    DiscoveryCandidateProfileDto,
    ProfileSectionRow,
} from '../types/discovery.types';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { CandidatePhotoGallery } from '../components/profile-detail/candidate-photo-gallery.component';
import { WhyYouMatchCard } from '../components/profile-detail/why-you-match-card.component';
import { ProfileSectionCard } from '../components/profile-detail/profile-section-card.component';
import { CandidateMedicalCard } from '../components/profile-detail/candidate-medical-card.component';
import { CandidateInterestsCard } from '../components/profile-detail/candidate-interests-card.component';
import { CandidateDetailActions } from '../components/profile-detail/candidate-detail-actions.component';
import { BlockCandidateModal } from '../components/profile-detail/block-candidate-modal.component';
import { PriorityIntroModal } from '../components/priority-intro-modal.component';
import { ReportUserModal } from '../../reports/components/report-user-modal.component';
import styles from './discovery-profile.module.css';

interface DiscoveryProfileRouteState {
    matchScore?: number;
    distanceKm?: number;
}

export const DiscoveryProfilePage: React.FC = () => {
    const { candidateId = '' } = useParams<{ candidateId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();

    const routeState = (location.state as DiscoveryProfileRouteState | null) ?? null;

    const {
        data: profileResponse,
        isLoading,
        isError,
        error,
        refetch,
    } = useGetCandidateProfileQuery(candidateId, { skip: !candidateId });

    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const canPurchaseCredits = priorityCreditsEnabled && allowCreditPurchases;
    const priorityIntroCreditCost = publicSettings?.priorityIntroCreditCost ?? PRIORITY_INTRO_CONSTANTS.CREDIT_COST;

    const { data: balanceResponse, isLoading: isCreditLoading } = useGetUserCreditBalanceQuery(undefined, {
        skip: !priorityCreditsEnabled,
    });
    const availableCredits = balanceResponse?.data?.balance ?? 0;

    const [passCandidate, { isLoading: isPassing }] = usePassCandidateMutation();
    const [sendConnectionRequest, { isLoading: isConnecting }] = useSendConnectionRequestMutation();
    const [addToPrivateList, { isLoading: isUpdatingList }] = useAddToPrivateListMutation();
    const [sendPriorityIntro, { isLoading: isSendingIntro }] = useSendPriorityIntroMutation();
    const [blockUser, { isLoading: isBlocking }] = useBlockUserMutation();

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isPriorityIntroOpen, setIsPriorityIntroOpen] = useState(false);
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [blockedViaReport, setBlockedViaReport] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [completedAction, setCompletedAction] = useState<CandidateCompletedAction | null>(null);
    const [prevCandidateId, setPrevCandidateId] = useState(candidateId);

    if (candidateId !== prevCandidateId) {
        setPrevCandidateId(candidateId);
        setCompletedAction(null);
        setActionError(null);
        setBlockedViaReport(false);
    }

    const isSubmittingAction = isPassing || isConnecting || isUpdatingList || isSendingIntro || isBlocking;
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!priorityCreditsEnabled && isPriorityIntroOpen) {
            setIsPriorityIntroOpen(false);
        }
    }, [priorityCreditsEnabled, isPriorityIntroOpen]);

    useEffect(() => {
        if (!actionError) return;
        const timer = setTimeout(() => setActionError(null), 5000);
        return () => clearTimeout(timer);
    }, [actionError]);

    const profile: DiscoveryCandidateProfileDto | undefined = profileResponse?.data;
    const effectiveMatchScore = profile?.matchScore || routeState?.matchScore || 0;
    const effectiveDistanceKm = profile?.distanceKm ?? routeState?.distanceKm ?? 0;

    const handleBackToDiscovery = () => {
        navigate(APP_ROUTES.APP.DISCOVERY);
    };

    const completeDecisionInPlace = (targetId: string, action: CandidateCompletedAction) => {
        evictCandidateFromDiscoveryCache(dispatch, targetId);
        setCompletedAction(action);
    };

    const handlePass = async () => {
        if (!profile || isSubmittingAction) return;
        setActionError(null);
        try {
            await passCandidate({ targetUserId: profile.id }).unwrap();
            evictCandidateFromDiscoveryCache(dispatch, profile.id);
            navigate(APP_ROUTES.APP.DISCOVERY);
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to pass profile.'));
        }
    };

    const handleReviewLater = async () => {
        if (!profile || isSubmittingAction) return;
        setActionError(null);
        try {
            await addToPrivateList({
                targetUserId: profile.id,
                listType: 'REVIEW_LATER',
            }).unwrap();
            completeDecisionInPlace(profile.id, 'REVIEW_LATER');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to save profile for review later.'));
        }
    };

    const handleShortlist = async () => {
        if (!profile || isSubmittingAction) return;
        setActionError(null);
        try {
            await addToPrivateList({
                targetUserId: profile.id,
                listType: 'SHORTLIST',
            }).unwrap();
            completeDecisionInPlace(profile.id, 'SHORTLISTED');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to shortlist profile.'));
        }
    };

    const handleConnect = async () => {
        if (!profile || isSubmittingAction) return;
        setActionError(null);
        try {
            const response = await sendConnectionRequest({ targetUserId: profile.id }).unwrap();
            const isMatch = Boolean(response?.message?.toLowerCase().includes('match'));
            completeDecisionInPlace(profile.id, isMatch ? 'MATCHED' : 'CONNECTED');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to send connection request.'));
        }
    };

    const handleConfirmPriorityIntro = async (message: string) => {
        if (!priorityCreditsEnabled || !profile || isSubmittingAction) return;
        setActionError(null);
        try {
            await sendPriorityIntro({
                targetUserId: profile.id,
                icebreakerMessage: message,
            }).unwrap();
            setIsPriorityIntroOpen(false);
            completeDecisionInPlace(profile.id, 'PRIORITY_INTRO_SENT');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to send priority introduction.'));
        }
    };

    const handleConfirmBlock = async (reason: BlockCandidateReason) => {
        if (!profile || isSubmittingAction) return;
        setActionError(null);
        try {
            await blockUser({ blockedId: profile.id, reason }).unwrap();
            setIsBlockModalOpen(false);
            evictCandidateFromDiscoveryCache(dispatch, profile.id);
            navigate(APP_ROUTES.APP.DISCOVERY);
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to block user.'));
        }
    };

    if (isLoading) {
        return (
            <div className={styles.pageContainer}>
                <div className={styles.contentWrap}>
                    <div className={styles.topHeader}>
                        <button type="button" className={styles.backBtn} onClick={handleBackToDiscovery}>
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="19" y1="12" x2="5" y2="12" />
                                <polyline points="12 19 5 12 12 5" />
                            </svg>
                            <span>Back to Discover</span>
                        </button>
                    </div>

                    <div className={styles.skeletonHero}>
                        <div className={styles.skeletonPhoto} />
                        <div className={styles.skeletonColumn}>
                            <div className={styles.skeletonBlockLg} />
                            <div className={styles.skeletonBlockMd} />
                            <div className={styles.skeletonBlockMd} />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (isError || !profile) {
        return (
            <div className={styles.pageContainer}>
                <div className={styles.contentWrap}>
                    <div className={styles.topHeader}>
                        <button type="button" className={styles.backBtn} onClick={handleBackToDiscovery}>
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="19" y1="12" x2="5" y2="12" />
                                <polyline points="12 19 5 12 12 5" />
                            </svg>
                            <span>Back to Discover</span>
                        </button>
                    </div>

                    <div className={styles.errorCard} role="alert">
                        <h1 className={styles.errorTitle}>Profile Unavailable</h1>
                        <p className={styles.errorMessage}>
                            {getErrorMessage(error, 'This candidate profile is unavailable or no longer accessible.')}
                        </p>
                        <div className={styles.errorActions}>
                            <button type="button" className={styles.secondaryBtn} onClick={() => refetch()}>
                                Retry
                            </button>
                            <button type="button" className={styles.primaryBtn} onClick={handleBackToDiscovery}>
                                Return to Discover
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const locationParts = [profile.city, profile.state, profile.country].filter(
        (part) => Boolean(part) && part !== 'Unknown',
    );
    const locationLabel = locationParts.slice(0, 2).join(', ') || 'Location hidden';
    const heightLabel = formatHeightDisplay(profile.heightCm);

    const statusBannerMap: Record<CandidateCompletedAction, { badge: string; message: string }> = {
        REVIEW_LATER: {
            badge: 'Review Later',
            message: `${profile.displayName} has been saved to your Review Later list.`,
        },
        SHORTLISTED: {
            badge: 'Shortlisted',
            message: `${profile.displayName} has been added to your Shortlist.`,
        },
        CONNECTED: {
            badge: 'Request Sent',
            message: `Connection request sent to ${profile.displayName}.`,
        },
        MATCHED: {
            badge: "It's a Match!",
            message: `You and ${profile.displayName} are now matched!`,
        },
        PRIORITY_INTRO_SENT: {
            badge: 'Priority Intro Sent',
            message: `Your priority introduction has been delivered to ${profile.displayName}.`,
        },
    };
    const activeStatusBanner = completedAction ? statusBannerMap[completedAction] : null;

    const lifestyleRows: ProfileSectionRow[] = [
        { label: 'Education', value: profile.education },
        { label: 'Occupation', value: profile.occupation },
        { label: 'Income', value: profile.incomeRange },
        { label: 'Religion', value: profile.religion },
        { label: 'Diet', value: formatDiscoveryEnumLabel(profile.diet) },
        { label: 'Smoking', value: formatDiscoveryEnumLabel(profile.smokingHabit) },
        { label: 'Drinking', value: formatDiscoveryEnumLabel(profile.drinkingHabit) },
        { label: 'Disability', value: formatDiscoveryEnumLabel(profile.disability) },
    ];

    const identityRows: ProfileSectionRow[] = [
        { label: 'Pronouns', value: profile.pronouns },
        { label: 'Gender Identity', value: profile.genderIdentity },
        { label: 'Sexual Orientation', value: profile.sexualOrientation },
        { label: 'Intersex Status', value: formatDiscoveryEnumLabel(profile.intersex) },
        { label: 'Languages', value: profile.languages },
        {
            label: 'Outness Level',
            value: profile.outnessLevel !== null ? `Level ${profile.outnessLevel}` : null,
        },
    ];

    const relationshipRows: ProfileSectionRow[] = [
        { label: 'Looking For', value: profile.lookingFor },
        {
            label: 'Relationship Goal',
            value: formatDiscoveryEnumLabel(profile.relationshipGoal),
        },
        {
            label: 'Relationship Status',
            value: formatDiscoveryEnumLabel(profile.relationshipStatus),
        },
        {
            label: 'Marital History',
            value: formatDiscoveryEnumLabel(profile.maritalStatus),
        },
        {
            label: 'Open to Adoption',
            value: formatDiscoveryEnumLabel(profile.openToAdoption),
        },
    ];

    const futurePlansRows: ProfileSectionRow[] = [
        {
            label: 'Immigration Ready',
            value: formatDiscoveryEnumLabel(profile.immigrationReady),
        },
        {
            label: 'Long-Term Goal',
            value: formatDiscoveryEnumLabel(profile.relationshipGoal),
            isBadgeList: true,
        },
        { label: 'Partner Expectations', value: profile.partnerExpectations },
    ];

    return (
        <div className={styles.pageContainer}>
            <div className={styles.contentWrap}>
                {/* Header Bar */}
                <header className={styles.topHeader}>
                    <button type="button" className={styles.backBtn} onClick={handleBackToDiscovery}>
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="19" y1="12" x2="5" y2="12" />
                            <polyline points="12 19 5 12 12 5" />
                        </svg>
                        <span>Back to Discover</span>
                    </button>

                    <div className={styles.menuWrap}>
                        <button
                            type="button"
                            className={styles.menuBtn}
                            onClick={() => setIsMenuOpen((prev) => !prev)}
                            aria-label="More profile options"
                            aria-expanded={isMenuOpen}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <circle cx="12" cy="5" r="2" />
                                <circle cx="12" cy="12" r="2" />
                                <circle cx="12" cy="19" r="2" />
                            </svg>
                        </button>

                        <AnimatePresence>
                            {isMenuOpen && (
                                <>
                                    <div className={styles.menuBackdrop} onClick={() => setIsMenuOpen(false)} />
                                    <motion.div
                                        className={styles.dropdownMenu}
                                        role="menu"
                                        initial={
                                            shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: -4 }
                                        }
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                                    >
                                        <button
                                            type="button"
                                            role="menuitem"
                                            className={styles.menuItem}
                                            onClick={() => {
                                                setIsMenuOpen(false);
                                                setIsReportModalOpen(true);
                                            }}
                                        >
                                            <svg
                                                width="15"
                                                height="15"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.1"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                                                <line x1="4" y1="22" x2="4" y2="15" />
                                            </svg>
                                            <span>Report User</span>
                                        </button>
                                        <button
                                            type="button"
                                            role="menuitem"
                                            className={styles.menuDangerItem}
                                            onClick={() => {
                                                setIsMenuOpen(false);
                                                setIsBlockModalOpen(true);
                                            }}
                                        >
                                            <svg
                                                width="15"
                                                height="15"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.1"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <circle cx="12" cy="12" r="10" />
                                                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                                            </svg>
                                            <span>Block User</span>
                                        </button>
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </div>
                </header>

                <AnimatePresence>
                    {actionError && (
                        <motion.div
                            className={styles.actionErrorBanner}
                            role="alert"
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: SILK_EASE }}
                        >
                            <span>{actionError}</span>
                            <button
                                type="button"
                                className={styles.errorCloseBtn}
                                onClick={() => setActionError(null)}
                                aria-label="Dismiss error"
                            >
                                &times;
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AnimatePresence>
                    {activeStatusBanner && (
                        <motion.div
                            className={styles.actionStatusBanner}
                            role="status"
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: SILK_EASE }}
                        >
                            <div className={styles.statusLeft}>
                                <span className={styles.statusPill}>{activeStatusBanner.badge}</span>
                                <span className={styles.statusText}>{activeStatusBanner.message}</span>
                            </div>
                            <button type="button" className={styles.statusBackBtn} onClick={handleBackToDiscovery}>
                                Back to Discover
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Hero Section */}
                <div className={styles.heroGrid}>
                    <motion.div
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.42, ease: EXPO_EASE }}
                    >
                        <CandidatePhotoGallery
                            displayName={profile.displayName}
                            photos={profile.photos}
                            blurPhotos={profile.blurPhotos}
                            matchScore={effectiveMatchScore}
                            outnessLevel={profile.outnessLevel}
                            isKycVerified={profile.isKycVerified}
                            isPhotoVerified={profile.isPhotoVerified}
                        />
                    </motion.div>

                    <div className={styles.heroRightCol}>
                        <motion.div
                            className={styles.identityHeader}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: 0.05, ease: EXPO_EASE }}
                        >
                            <h1 className={styles.displayName}>{profile.displayName}</h1>
                            <p className={styles.locationRow}>
                                <svg
                                    width="15"
                                    height="15"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                    <circle cx="12" cy="10" r="3" />
                                </svg>
                                <span>{locationLabel}</span>
                                <span className={styles.dot}>&bull;</span>
                                <span>{effectiveDistanceKm} km away</span>
                            </p>

                            <div className={styles.identityPills}>
                                {profile.genderIdentity && (
                                    <span className={styles.primaryChip}>{profile.genderIdentity}</span>
                                )}
                                {profile.pronouns && <span className={styles.neutralChip}>{profile.pronouns}</span>}
                                {profile.customLabel && (
                                    <span className={styles.neutralChip}>{profile.customLabel}</span>
                                )}
                            </div>

                            <div className={styles.quickMetaRow}>
                                {profile.age !== null && (
                                    <span className={styles.quickMetaItem}>{profile.age} Years</span>
                                )}
                                {heightLabel && <span className={styles.quickMetaItem}>{heightLabel}</span>}
                                {profile.occupation && (
                                    <span className={styles.quickMetaItem}>{profile.occupation}</span>
                                )}
                                {profile.education.length > 0 && (
                                    <span className={styles.quickMetaItem}>{profile.education[0]}</span>
                                )}
                            </div>
                        </motion.div>

                        <motion.div
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: 0.1, ease: EXPO_EASE }}
                        >
                            <WhyYouMatchCard
                                matchScore={effectiveMatchScore}
                                highlights={profile.compatibilityHighlights}
                            />
                        </motion.div>

                        {profile.bio && (
                            <motion.section
                                className={styles.aboutCard}
                                aria-label={DISCOVERY_PROFILE_SECTION_TITLES.ABOUT_ME}
                                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: 0.15, ease: EXPO_EASE }}
                            >
                                <h2 className={styles.aboutTitle}>{DISCOVERY_PROFILE_SECTION_TITLES.ABOUT_ME}</h2>
                                <p className={styles.bioBody}>{profile.bio}</p>
                            </motion.section>
                        )}
                    </div>
                </div>

                {/* Details Grid */}
                <div className={styles.detailsGrid}>
                    <ScrollReveal delay={0}>
                        <ProfileSectionCard
                            title={DISCOVERY_PROFILE_SECTION_TITLES.LIFESTYLE_BACKGROUND}
                            rows={lifestyleRows}
                            icon={
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                                </svg>
                            }
                        />
                    </ScrollReveal>

                    <ScrollReveal delay={0.05}>
                        <ProfileSectionCard
                            title={DISCOVERY_PROFILE_SECTION_TITLES.IDENTITY_DETAILS}
                            rows={identityRows}
                            icon={
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            }
                        />
                    </ScrollReveal>

                    <ScrollReveal delay={0.05}>
                        <ProfileSectionCard
                            title={DISCOVERY_PROFILE_SECTION_TITLES.RELATIONSHIP_FAMILY}
                            rows={relationshipRows}
                            icon={
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                            }
                        />
                    </ScrollReveal>

                    <ScrollReveal delay={0.1}>
                        <ProfileSectionCard
                            title={DISCOVERY_PROFILE_SECTION_TITLES.FUTURE_PLANS}
                            rows={futurePlansRows}
                            icon={
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polygon points="12 2 19 21 12 17 5 21 12 2" />
                                </svg>
                            }
                        />
                    </ScrollReveal>

                    <ScrollReveal delay={0.05}>
                        <CandidateMedicalCard medicalRecord={profile.medicalRecord} />
                    </ScrollReveal>

                    <ScrollReveal delay={0.1}>
                        <CandidateInterestsCard interests={profile.interests} selectedTraits={profile.selectedTraits} />
                    </ScrollReveal>
                </div>
            </div>

            <CandidateDetailActions
                onPass={handlePass}
                onReviewLater={handleReviewLater}
                onShortlist={handleShortlist}
                onConnect={handleConnect}
                onOpenPriorityIntro={() => {
                    if (priorityCreditsEnabled) {
                        setIsPriorityIntroOpen(true);
                    }
                }}
                showPriorityIntro={priorityCreditsEnabled}
                priorityIntroCreditCost={priorityIntroCreditCost}
                completedAction={completedAction}
                disabled={isSubmittingAction}
            />

            <PriorityIntroModal
                isOpen={isPriorityIntroOpen && priorityCreditsEnabled}
                recipientName={profile.displayName}
                recipientPhotoUrl={profile.blurPhotos ? null : (profile.photos[0] ?? null)}
                onClose={() => setIsPriorityIntroOpen(false)}
                onConfirm={handleConfirmPriorityIntro}
                isSubmitting={isSendingIntro}
                availableCredits={availableCredits}
                isCreditLoading={isCreditLoading}
                creditCost={priorityIntroCreditCost}
                canBuyCredits={canPurchaseCredits}
                onBuyCredits={
                    canPurchaseCredits
                        ? () => {
                              setIsPriorityIntroOpen(false);
                              navigate(APP_ROUTES.PROFILE.BILLING);
                          }
                        : undefined
                }
            />

            <BlockCandidateModal
                isOpen={isBlockModalOpen}
                candidateName={profile.displayName}
                isSubmitting={isBlocking}
                onClose={() => setIsBlockModalOpen(false)}
                onConfirm={handleConfirmBlock}
            />

            <ReportUserModal
                isOpen={isReportModalOpen}
                reportedUserId={profile.id}
                reportedUserName={profile.displayName}
                source="PROFILE"
                onClose={() => {
                    setIsReportModalOpen(false);
                    if (blockedViaReport) {
                        navigate(APP_ROUTES.APP.DISCOVERY);
                    }
                }}
                onSubmitted={(result) => {
                    if (result.blockedUser) {
                        evictCandidateFromDiscoveryCache(dispatch, profile.id);
                        setBlockedViaReport(true);
                    }
                }}
            />
        </div>
    );
};
