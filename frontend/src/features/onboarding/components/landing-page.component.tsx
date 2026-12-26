import React, { useMemo, type PointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useAppSelector } from '../../../app/hooks';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { isUserFullyOnboarded, resolveAuthenticatedDestination } from '../../auth/utils/auth-navigation.util';
import Topography from '../../../shared/components/ui/topography/topography.component';
import {
    EXPO_EASE,
    MaskedTextReveal,
    ScrollReveal,
    ScrollScaleStage,
    SILK_EASE,
} from '../../../shared/components/motion';
import { FeaturesCurtain } from './features-curtain.component';
import { JourneyScroll } from './journey-scroll.component';
import styles from './landing-page.module.css';

export const LandingComponent: React.FC = () => {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAppSelector((state) => state.auth);
    const { publicSettings } = usePublicSettings();
    const reduced = useReducedMotion();

    const platformDescription = publicSettings?.platformDescription?.trim();
    const allowRegistrations = publicSettings?.allowRegistrations ?? true;
    const requireProfileCompletion = publicSettings?.requireProfileCompletion ?? true;

    // Subtle pointer-reactive tilt for the hero highlight
    const angleX = useMotionValue(0);
    const angleY = useMotionValue(0);
    const rotateX = useSpring(angleX, { stiffness: 75, damping: 22 });
    const rotateY = useSpring(angleY, { stiffness: 75, damping: 22 });

    const handleHeroPointerMove = (event: PointerEvent<HTMLElement>) => {
        if (reduced || event.pointerType !== 'mouse') return;
        angleX.set((0.5 - event.clientY / window.innerHeight) * 6);
        angleY.set((event.clientX / window.innerWidth - 0.5) * 10);
    };

    const handleHeroPointerLeave = () => {
        angleX.set(0);
        angleY.set(0);
    };

    // Calculate onboarding progress using strict data presence checks
    const { progress, nextRoute, stepName } = useMemo(() => {
        if (!isAuthenticated || !user) return { progress: 0, nextRoute: APP_ROUTES.PUBLIC.REGISTER, stepName: '' };

        // 1. MASTER COMPLETION CHECK
        const isFullyOnboarded = isUserFullyOnboarded(user);

        if (isFullyOnboarded) {
            // Check if the AI interview is pending
            if (!user.castingDirectorCompleted) {
                return {
                    progress: 95,
                    nextRoute: APP_ROUTES.APP.CASTING_DIRECTOR,
                    stepName: 'Casting Director Interview',
                };
            }
            // Fully ready for the discovery feed
            return { progress: 100, nextRoute: APP_ROUTES.APP.DISCOVERY, stepName: 'Platform Ready' };
        }

        // 2. Check KYC (Phases 3-8)
        if (!user.kycCompleted) {
            const kyc = user.kycVerification;
            if (kyc?.verificationSubmitted && kyc?.reviewDecision !== 'APPROVED') {
                return { progress: 40, nextRoute: APP_ROUTES.ONBOARDING.KYC, stepName: 'Awaiting Admin Review' };
            }
            if (kyc?.selfieVerificationStatus === 'APPROVED') {
                return { progress: 25, nextRoute: APP_ROUTES.ONBOARDING.KYC, stepName: 'Complete Liveness & Review' };
            }
            if (kyc?.documentType) {
                return { progress: 15, nextRoute: APP_ROUTES.ONBOARDING.KYC, stepName: 'Live Selfie Capture' };
            }
            return { progress: 10, nextRoute: APP_ROUTES.ONBOARDING.KYC, stepName: 'Identity Verification' };
        }

        // 3. Check Profile Onboarding (Phases 9-12)
        const step = user.onboardingStep || 0;
        const prefs = user.preference;
        const prof = user.profile;

        const hasCompletedPreferences = !!prefs?.relationshipGoals;
        if (step === 5 || hasCompletedPreferences) {
            return { progress: 90, nextRoute: APP_ROUTES.ONBOARDING.BIO, stepName: 'Bio Generation' };
        }

        const hasCompletedLifestyle = !!prof?.occupation;
        if (step === 4 || hasCompletedLifestyle) {
            return { progress: 80, nextRoute: APP_ROUTES.ONBOARDING.PREFERENCES, stepName: 'Partner Preferences' };
        }

        const hasCompletedPersona = !!prof?.displayName;
        if (step === 3 || hasCompletedPersona) {
            return { progress: 65, nextRoute: APP_ROUTES.ONBOARDING.LIFESTYLE, stepName: 'Lifestyle Details' };
        }

        return { progress: 50, nextRoute: APP_ROUTES.ONBOARDING.PROFILE, stepName: 'Build Persona' };
    }, [user, isAuthenticated]);

    const isPartiallyOnboarded = isAuthenticated && progress < 100;
    const platformEntryRoute = resolveAuthenticatedDestination(user, false);

    const scrollToJourney = () => {
        document.getElementById('journey')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    };

    return (
        <div className={styles.landingContainer}>
            {/* Background Canvas Layer */}
            <div className={styles.topographyBackground}>
                <Topography
                    lightMode={true}
                    lowColor="#6d28d9"
                    midColor="#ec4899"
                    highColor="#06b6d4"
                    speed={0.35}
                    morphAmount={3}
                    morphSpeed={0.05}
                    bands={2}
                    thickness={0.01}
                    scale={2}
                    pixelSize={1}
                    glow={0.16}
                    colorMode="elevation"
                    contrast={3}
                    brightness={1}
                    fillBands={false}
                    opacity={1}
                    grain={true}
                    grainIntensity={0.018}
                    mouseInteraction={true}
                    mouseRadius={0.3}
                    mouseStrength={0.4}
                />
            </div>

            {/* Foreground Content */}
            <div className={styles.pageContent}>
                {/* Conditional Resume Widget for Authenticated Incomplete Users */}
                {isPartiallyOnboarded && (
                    <ScrollReveal
                        direction="down"
                        distance={20}
                        duration={0.8}
                        once={true}
                        className={styles.resumeWidget}
                    >
                        <motion.div
                            className={styles.resumeContent}
                            whileHover={reduced ? undefined : { y: -2 }}
                            transition={{ duration: 0.22, ease: SILK_EASE }}
                        >
                            <div className={styles.resumeLeft}>
                                <div className={styles.resumeRingWrap} aria-hidden="true">
                                    <svg className={styles.resumeRingSvg} viewBox="0 0 48 48">
                                        <circle className={styles.resumeRingTrack} cx="24" cy="24" r="20" />
                                        <motion.circle
                                            className={styles.resumeRingFill}
                                            cx="24"
                                            cy="24"
                                            r="20"
                                            initial={reduced ? false : { pathLength: 0 }}
                                            animate={{ pathLength: Math.max(0, Math.min(1, progress / 100)) }}
                                            transition={{ duration: reduced ? 0 : 0.85, ease: EXPO_EASE }}
                                        />
                                    </svg>
                                    <span className={styles.resumeRingValue}>{progress}%</span>
                                </div>

                                <div className={styles.resumeText}>
                                    <div className={styles.resumeTitleRow}>
                                        <h3 className={styles.resumeTitle}>Your Profile is {progress}% Complete</h3>
                                        <span className={`${styles.resumeStepPill} ${styles.resumeStepPillDesktop}`}>
                                            Next: {stepName}
                                        </span>
                                    </div>
                                    <p className={styles.resumeDesc}>
                                        {requireProfileCompletion
                                            ? 'Complete your profile to unlock matchmaking and community features.'
                                            : 'You can enter the platform now or finish your profile anytime.'}
                                    </p>
                                </div>
                            </div>

                            <div className={styles.resumeAction}>
                                <span className={`${styles.resumeStepPill} ${styles.resumeStepPillMobile}`}>
                                    Next: {stepName}
                                </span>
                                <div className={styles.resumeActionButtons}>
                                    {!requireProfileCompletion && (
                                        <motion.button
                                            type="button"
                                            className={styles.resumeSecondaryBtn}
                                            onClick={() => navigate(platformEntryRoute)}
                                            whileHover={reduced ? undefined : { y: -1 }}
                                            whileTap={reduced ? undefined : { scale: 0.97 }}
                                        >
                                            Enter Platform
                                        </motion.button>
                                    )}
                                    <motion.button
                                        type="button"
                                        className={styles.resumeBtn}
                                        onClick={() => navigate(nextRoute)}
                                        whileHover={reduced ? undefined : { y: -1, scale: 1.02 }}
                                        whileTap={reduced ? undefined : { scale: 0.97 }}
                                    >
                                        {requireProfileCompletion ? 'Resume Journey' : 'Complete Profile'}
                                    </motion.button>
                                </div>
                            </div>
                        </motion.div>
                    </ScrollReveal>
                )}

                {/* Hero Section */}
                <section
                    className={styles.hero}
                    onPointerMove={handleHeroPointerMove}
                    onPointerLeave={handleHeroPointerLeave}
                >
                    <motion.div
                        className={styles.heroInner}
                        style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
                    >
                        <motion.div
                            className={styles.heroPill}
                            initial={reduced ? false : { opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.85, delay: 0.08, ease: EXPO_EASE }}
                        >
                            <span className={styles.heroPillDot} aria-hidden="true" />
                            <span>Every love story deserves a safe beginning</span>
                        </motion.div>

                        <h1 className={styles.heroTitle}>
                            <MaskedTextReveal mode="mount" delay={0.18} duration={1.05}>
                                Where <span className={styles.highlightHeart}>Hearts</span> Meet
                            </MaskedTextReveal>
                            <br />
                            <MaskedTextReveal mode="mount" delay={0.34} duration={1.08}>
                                and <span className={styles.highlight}>Merge.</span>
                            </MaskedTextReveal>
                        </h1>

                        <motion.p
                            className={styles.heroSubtitle}
                            initial={reduced ? false : { opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.95, delay: 0.48, ease: EXPO_EASE }}
                        >
                            {platformDescription ||
                                'Bound by Gravity, United for Eternity. A secure, inclusive space designed for everyone to find their lifelong partner.'}
                        </motion.p>

                        <motion.div
                            className={styles.heroActions}
                            initial={reduced ? false : { opacity: 0, y: 22 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.9, delay: 0.62, ease: EXPO_EASE }}
                        >
                            {!isAuthenticated ? (
                                <button
                                    className={styles.primaryBtn}
                                    onClick={() =>
                                        navigate(
                                            allowRegistrations ? APP_ROUTES.PUBLIC.REGISTER : APP_ROUTES.PUBLIC.LOGIN,
                                        )
                                    }
                                >
                                    {allowRegistrations ? 'Find Your Match' : 'Sign In'}
                                </button>
                            ) : (
                                <button
                                    className={styles.primaryBtn}
                                    onClick={() =>
                                        navigate(isPartiallyOnboarded ? nextRoute : APP_ROUTES.APP.DISCOVERY)
                                    }
                                >
                                    {isPartiallyOnboarded ? 'Continue Onboarding' : 'Open Discovery'}
                                </button>
                            )}

                            <button type="button" className={styles.secondaryBtn} onClick={scrollToJourney}>
                                Explore the Journey
                            </button>
                        </motion.div>
                    </motion.div>
                </section>

                {/* Journey Section */}
                <JourneyScroll />

                {/* Features Curtain Section */}
                <FeaturesCurtain />

                {/* Closing CTA Section */}
                <section className={styles.ctaSection}>
                    <ScrollScaleStage className={styles.ctaStage} minScale={0.92} maxRotateX={6} minOpacity={0.35}>
                        <div className={styles.ctaCard}>
                            <h2 className={styles.sectionTitle}>From Meeting to Eternity.</h2>
                            <p className={styles.ctaSubtitle}>Love That Naturally Merges.</p>
                            {!isAuthenticated ? (
                                <button
                                    className={styles.primaryBtn}
                                    onClick={() =>
                                        navigate(
                                            allowRegistrations ? APP_ROUTES.PUBLIC.REGISTER : APP_ROUTES.PUBLIC.LOGIN,
                                        )
                                    }
                                >
                                    {allowRegistrations ? 'Create Your Free Profile' : 'Sign In'}
                                </button>
                            ) : isPartiallyOnboarded ? (
                                <button
                                    className={styles.primaryBtn}
                                    onClick={() => navigate(requireProfileCompletion ? nextRoute : platformEntryRoute)}
                                >
                                    {requireProfileCompletion ? 'Complete Your Profile' : 'Enter Platform'}
                                </button>
                            ) : (
                                <button
                                    className={styles.primaryBtn}
                                    onClick={() => navigate(APP_ROUTES.APP.PROFILE_LIVE)}
                                >
                                    Enter Platform
                                </button>
                            )}
                        </div>
                    </ScrollScaleStage>
                </section>
            </div>
        </div>
    );
};
