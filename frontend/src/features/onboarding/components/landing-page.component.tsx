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
    ScrollParallax,
    ScrollProgressBar,
    ScrollReveal,
    ScrollScaleStage,
    ScrollStagger,
    ScrollStaggerItem,
} from '../../../shared/components/motion';
import styles from './landing-page.module.css';

const JOURNEY_STEPS = [
    { letter: 'M', title: 'Meet', desc: 'Discover authentic connections.' },
    { letter: 'E', title: 'Engage', desc: 'Commit to a shared future.' },
    { letter: 'R', title: 'Romance', desc: 'Watch emotional bonds grow.' },
    { letter: 'G', title: 'Gravity', desc: 'The natural pull of two hearts.' },
    { letter: 'E', title: 'Eternity', desc: 'A bond that lasts forever.' },
] as const;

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
            <ScrollProgressBar />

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
                        <div className={styles.resumeContent}>
                            <div className={styles.resumeText}>
                                <h3 className={styles.resumeTitle}>Your Profile is {progress}% Complete</h3>
                                <p className={styles.resumeDesc}>
                                    {requireProfileCompletion
                                        ? `Next step: ${stepName}. Complete your profile to access matchmaking and community features.`
                                        : `Optional next step: ${stepName}. You can already enter the platform or complete your profile anytime.`}
                                </p>
                            </div>
                            <div className={styles.resumeAction}>
                                <div className={styles.progressBar}>
                                    <div className={styles.progressFill} style={{ width: `${progress}%` }} />
                                </div>
                                <button className={styles.resumeBtn} onClick={() => navigate(nextRoute)}>
                                    {requireProfileCompletion ? 'Resume Journey' : 'Complete Profile (Optional)'}
                                </button>
                                {!requireProfileCompletion && (
                                    <button className={styles.resumeBtn} onClick={() => navigate(platformEntryRoute)}>
                                        Enter Platform
                                    </button>
                                )}
                            </div>
                        </div>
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
                            initial={reduced ? false : { opacity: 0, y: 16, filter: 'blur(4px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            transition={{ duration: 0.85, delay: 0.08, ease: EXPO_EASE }}
                        >
                            <span className={styles.heroPillDot} aria-hidden="true" />
                            <span>Every love story deserves a safe beginning</span>
                        </motion.div>

                        <h1 className={styles.heroTitle}>
                            <MaskedTextReveal mode="mount" delay={0.18} duration={1.05}>
                                Where Hearts Meet
                            </MaskedTextReveal>
                            <br />
                            <MaskedTextReveal mode="mount" delay={0.34} duration={1.08}>
                                and <span className={styles.highlight}>Merge.</span>
                            </MaskedTextReveal>
                        </h1>

                        <motion.p
                            className={styles.heroSubtitle}
                            initial={reduced ? false : { opacity: 0, y: 24, filter: 'blur(4px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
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
                <section id="journey" className={styles.journeySection}>
                    <div className={styles.sectionHeader}>
                        <ScrollReveal direction="up" distance={26} duration={0.9} blur={4} amount={0.1}>
                            <h2 className={styles.sectionTitle}>The MERGE Journey</h2>
                        </ScrollReveal>
                        <ScrollReveal direction="up" distance={20} duration={0.9} delay={0.1} amount={0.1}>
                            <p className={styles.sectionSubtitle}>Two Souls, One Journey.</p>
                        </ScrollReveal>
                    </div>

                    <ScrollStagger className={styles.journeySteps} staggerDelay={0.12}>
                        {JOURNEY_STEPS.map((step) => (
                            <ScrollStaggerItem key={step.title} className={styles.step} distance={42}>
                                <div className={styles.stepIcon}>{step.letter}</div>
                                <div className={styles.stepBody}>
                                    <div className={styles.stepTitle}>{step.title}</div>
                                    <div className={styles.stepDesc}>{step.desc}</div>
                                </div>
                            </ScrollStaggerItem>
                        ))}
                    </ScrollStagger>
                </section>

                {/* Features Bento Section */}
                <section id="features" className={styles.featuresSection}>
                    <div className={styles.sectionHeader}>
                        <ScrollReveal direction="up" distance={26} duration={0.9} blur={4} amount={0.1}>
                            <h2 className={styles.sectionTitle}>A Space Designed for You</h2>
                        </ScrollReveal>
                        <ScrollReveal direction="up" distance={20} duration={0.9} delay={0.1} amount={0.1}>
                            <p className={styles.sectionSubtitle}>Trusted, inclusive, and built on privacy.</p>
                        </ScrollReveal>
                    </div>

                    <ScrollStagger className={styles.featuresGrid} staggerDelay={0.12}>
                        <ScrollStaggerItem className={`${styles.featureCard} ${styles.bentoSpan5}`} distance={44}>
                            <div className={styles.iconBox}>
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#6D28D9"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                </svg>
                            </div>
                            <h3 className={styles.featureTitle}>Love for Everyone</h3>
                            <p className={styles.featureDesc}>
                                Comprehensive LGBTQIA+ inclusive matching algorithms that understand nuance.
                            </p>
                        </ScrollStaggerItem>

                        <ScrollStaggerItem className={`${styles.featureCard} ${styles.bentoSpan7}`} distance={44}>
                            <div className={styles.iconBox}>
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#6D28D9"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                    <path d="M9 12l2 2 4-4" />
                                </svg>
                            </div>
                            <h3 className={styles.featureTitle}>The Catfish Loop</h3>
                            <p className={styles.featureDesc}>
                                Advanced AI liveness checks combined with Government ID verification for a secure
                                community.
                            </p>
                        </ScrollStaggerItem>

                        <ScrollStaggerItem className={`${styles.featureCard} ${styles.bentoSpan7}`} distance={44}>
                            <div className={styles.iconBox}>
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#6D28D9"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                            </div>
                            <h3 className={styles.featureTitle}>Privacy First</h3>
                            <p className={styles.featureDesc}>
                                Blurred photo vaults and intuitive Outness Spectrum sliders put you in control of your
                                visibility.
                            </p>
                        </ScrollStaggerItem>

                        <ScrollStaggerItem
                            className={`${styles.featureCard} ${styles.featureCardSpotlight} ${styles.bentoSpan5}`}
                            distance={44}
                        >
                            <ScrollParallax offset={14}>
                                <div className={styles.iconBox}>
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6D28D9"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                </div>
                            </ScrollParallax>
                            <div>
                                <h3 className={styles.featureTitle}>Scene Partner</h3>
                                <p className={styles.featureDesc}>
                                    Your personal AI dating coach. Optimize your profile, practice conversations, and
                                    build confidence before your first meet.
                                </p>
                            </div>
                        </ScrollStaggerItem>
                    </ScrollStagger>
                </section>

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
