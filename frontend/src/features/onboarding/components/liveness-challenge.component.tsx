import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useSubmitLivenessMutation } from '../api/kyc.api';
import { useAppDispatch } from '../../../app/hooks';
import { addLivenessResult } from '../slices/kyc.slice';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { getErrorMessage } from '../../../shared/utils/error.util';
import styles from './liveness-challenge.module.css';
import { useRollingBuffer } from '../hooks/use-rolling-buffer.hook';
import { calculateEAR, calculateSmileRatio, calculateYawRatio } from '../utils/liveness-heuristics.util';
import type { Results } from '@mediapipe/face_mesh';
import type { MediaPipeCamera, MediaPipeFaceMesh, MediaPipeWindow } from '../types';

const LIVENESS_PROMPTS = [
    { id: 'BLINK', label: 'Blink Eyes', hint: 'Blink both eyes naturally' },
    { id: 'TURN_LEFT', label: 'Turn Head Left', hint: 'Gently turn your head to the left' },
    { id: 'TURN_RIGHT', label: 'Turn Head Right', hint: 'Gently turn your head to the right' },
    { id: 'SMILE', label: 'Smile Naturally', hint: 'Look forward and give a natural smile' },
] as const;

const formatLivenessError = (rawMessage: string, promptId: string): string => {
    const lower = rawMessage.toLowerCase();
    if (lower.includes('blink') || (lower.includes('failed') && promptId === 'BLINK')) {
        return "We couldn't clearly see your blink. Please face the camera and blink naturally.";
    }
    if (lower.includes('turn_left') || (lower.includes('failed') && promptId === 'TURN_LEFT')) {
        return "We couldn't detect your left turn. Please turn your head gently to the left.";
    }
    if (lower.includes('turn_right') || (lower.includes('failed') && promptId === 'TURN_RIGHT')) {
        return "We couldn't detect your right turn. Please turn your head gently to the right.";
    }
    if (lower.includes('smile') || (lower.includes('failed') && promptId === 'SMILE')) {
        return "We couldn't clearly see your smile. Please look forward and smile naturally.";
    }
    if (lower.includes('prompt')) {
        return "We couldn't verify that movement. Please keep your face centered and try again.";
    }
    return rawMessage;
};

const FEATURE_ITEMS = [
    {
        label: 'Real Verification',
        icon: (
            <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
            </svg>
        ),
    },
    {
        label: 'Anti-Spoofing',
        icon: (
            <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
        ),
    },
    {
        label: 'Safer Community',
        icon: (
            <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
    {
        label: 'Privacy Protected',
        icon: (
            <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
        ),
    },
] as const;

const CHECKLIST_ITEMS = ['Face fully visible', 'Good lighting', 'Stay inside frame', 'No face coverings'] as const;

export const LivenessChallenge = ({ onSuccess }: { onSuccess: () => void }) => {
    const dispatch = useAppDispatch();
    const shouldReduceMotion = useReducedMotion();
    const [submitLiveness] = useSubmitLivenessMutation();
    const { startBuffering, stopBuffering, extractAndResetBuffer } = useRollingBuffer();

    const videoRef = useRef<HTMLVideoElement>(null);
    const cameraRef = useRef<MediaPipeCamera | null>(null);
    const promptIndexRef = useRef(0);
    const isProcessingRef = useRef(false);
    const meshResultsHandlerRef = useRef<(results: Results) => void>(() => {});

    const [streamReady, setStreamReady] = useState(false);
    const [faceDetected, setFaceDetected] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [justVerified, setJustVerified] = useState(false);
    const [displayIndex, setDisplayIndex] = useState(0);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!videoRef.current) return;

        let faceMeshInstance: MediaPipeFaceMesh | null = null;
        const mpWindow = window as unknown as MediaPipeWindow;

        const initMediaPipe = async () => {
            try {
                if (!mpWindow.FaceMesh || !mpWindow.Camera) {
                    const loadScript = (src: string) =>
                        new Promise((resolve, reject) => {
                            const script = document.createElement('script');
                            script.src = src;
                            script.crossOrigin = 'anonymous';
                            script.onload = resolve;
                            script.onerror = () => reject(new Error(`Failed to load ${src}`));
                            document.head.appendChild(script);
                        });

                    await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');
                    await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js');
                }

                const FaceMeshConstructor = mpWindow.FaceMesh;
                const CameraConstructor = mpWindow.Camera;

                if (!FaceMeshConstructor || !CameraConstructor || !videoRef.current) {
                    throw new Error('MediaPipe constructors failed to initialize.');
                }

                faceMeshInstance = new FaceMeshConstructor({
                    locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
                });

                faceMeshInstance.setOptions({
                    maxNumFaces: 1,
                    refineLandmarks: true,
                    minDetectionConfidence: 0.5,
                    minTrackingConfidence: 0.5,
                });

                faceMeshInstance.onResults((results: Results) => meshResultsHandlerRef.current(results));

                const camera = new CameraConstructor(videoRef.current, {
                    onFrame: async () => {
                        if (videoRef.current && faceMeshInstance) {
                            await faceMeshInstance.send({ image: videoRef.current });
                        }
                    },
                    width: 1280,
                    height: 720,
                });

                await camera.start();
                setStreamReady(true);

                if (videoRef.current?.srcObject) {
                    startBuffering(videoRef.current.srcObject as MediaStream);
                }

                cameraRef.current = camera;
            } catch {
                setError('Failed to initialize camera verification. Please check your connection.');
            }
        };

        void initMediaPipe();

        return () => {
            stopBuffering();
            if (cameraRef.current) cameraRef.current.stop();
            if (faceMeshInstance) faceMeshInstance.close();
        };
    }, [startBuffering, stopBuffering]);

    const executeAsynchronousDispatch = async (promptId: string) => {
        isProcessingRef.current = true;
        setIsSyncing(true);
        setError(null);

        const { blob, mimeType } = await extractAndResetBuffer();
        const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';

        const formData = new FormData();
        formData.append('video', blob, `liveness.${extension}`);
        formData.append('promptType', promptId);

        try {
            await submitLiveness(formData).unwrap();

            dispatch(addLivenessResult({ prompt: promptId, completed: true }));
            setIsSyncing(false);
            setJustVerified(true);
            setTimeout(() => setJustVerified(false), 750);

            const nextIndex = promptIndexRef.current + 1;
            promptIndexRef.current = nextIndex;
            setDisplayIndex(nextIndex);

            if (nextIndex >= LIVENESS_PROMPTS.length) {
                stopBuffering();
                onSuccess();
            } else {
                setTimeout(() => {
                    isProcessingRef.current = false;
                }, 1500);
            }
        } catch (err: unknown) {
            isProcessingRef.current = false;
            setIsSyncing(false);
            const rawMsg = getErrorMessage(err, "We couldn't verify that movement. Please try again.");
            setError(formatLivenessError(rawMsg, promptId));
        }
    };

    const isFaceAlignedInOval = (landmarks: Results['multiFaceLandmarks'][number]): boolean => {
        if (!landmarks || landmarks.length === 0) return false;
        let minX = 1;
        let maxX = 0;
        let minY = 1;
        let maxY = 0;

        for (const pt of landmarks) {
            if (pt.x < minX) minX = pt.x;
            if (pt.x > maxX) maxX = pt.x;
            if (pt.y < minY) minY = pt.y;
            if (pt.y > maxY) maxY = pt.y;
        }

        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        const faceHeight = maxY - minY;

        // Oval sits at (0.5, 0.49) with rx=0.21, ry=0.36 in normalized frame coordinates
        const isCentered = Math.abs(centerX - 0.5) < 0.13 && Math.abs(centerY - 0.49) < 0.15;
        const isReasonableSize = faceHeight > 0.22 && faceHeight < 0.75;
        const isInsideBounds = minY > 0.06 && maxY < 0.94 && minX > 0.15 && maxX < 0.85;

        return isCentered && isReasonableSize && isInsideBounds;
    };

    const handleMeshResults = (results: Results) => {
        const landmarks = results.multiFaceLandmarks?.[0];
        const hasFace = Boolean(landmarks);
        const aligned = landmarks ? isFaceAlignedInOval(landmarks) : false;
        setFaceDetected((prev) => (prev !== aligned ? aligned : prev));

        if (!hasFace || !landmarks) return;
        if (isProcessingRef.current || promptIndexRef.current >= LIVENESS_PROMPTS.length) return;
        const currentPrompt = LIVENESS_PROMPTS[promptIndexRef.current].id;
        let actionDetected = false;

        switch (currentPrompt) {
            case 'BLINK':
                actionDetected = calculateEAR(landmarks) < 0.18;
                break;
            case 'TURN_LEFT':
                actionDetected = calculateYawRatio(landmarks) < 0.35;
                break;
            case 'TURN_RIGHT':
                actionDetected = calculateYawRatio(landmarks) > 0.65;
                break;
            case 'SMILE': {
                const yaw = calculateYawRatio(landmarks);
                const isLookingForward = yaw > 0.4 && yaw < 0.6;
                actionDetected = isLookingForward && calculateSmileRatio(landmarks) > 0.45;
                break;
            }
        }

        if (actionDetected) void executeAsynchronousDispatch(currentPrompt);
    };

    useEffect(() => {
        meshResultsHandlerRef.current = handleMeshResults;
    });

    const isAllComplete = displayIndex >= LIVENESS_PROMPTS.length;
    const activePrompt = !isAllComplete ? LIVENESS_PROMPTS[displayIndex] : null;
    const progressRatio = Math.min(displayIndex / LIVENESS_PROMPTS.length, 1);

    const leftVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.5,
                ease: EXPO_EASE,
                staggerChildren: shouldReduceMotion ? 0 : 0.06,
            },
        },
    };

    const itemVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: SILK_EASE },
        },
    };

    return (
        <div className={styles.container}>
            <motion.div className={styles.leftPanel} variants={leftVariants} initial="hidden" animate="visible">
                <motion.div className={styles.stepPill} variants={itemVariants}>
                    <span className={styles.stepDot} aria-hidden="true" />
                    <span>Step 4 of 5</span>
                </motion.div>

                <motion.h1 className={styles.mainTitle} variants={itemVariants}>
                    Verify You're Really Here.
                </motion.h1>
                <motion.p className={styles.subtitle} variants={itemVariants}>
                    Complete a quick liveness check to confirm you're physically present.
                </motion.p>

                <motion.div className={styles.featuresGrid} variants={itemVariants}>
                    {FEATURE_ITEMS.map((item) => (
                        <motion.div
                            key={item.label}
                            className={styles.featureCard}
                            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.iconWrapper} aria-hidden="true">
                                {item.icon}
                            </div>
                            <span>{item.label}</span>
                        </motion.div>
                    ))}
                </motion.div>

                <motion.div className={styles.progressBox} variants={itemVariants}>
                    <h2 className={styles.progressTitle}>Verification Progress</h2>

                    <ul className={styles.progressList}>
                        {LIVENESS_PROMPTS.map((prompt, index) => {
                            const isActive = index === displayIndex;
                            const isDone = index < displayIndex;

                            return (
                                <li
                                    key={prompt.id}
                                    className={`${styles.progressItem} ${
                                        isActive
                                            ? styles.activeStep
                                            : isDone
                                              ? styles.completedStep
                                              : styles.pendingStep
                                    }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="liveness-active-step"
                                            className={styles.activeHighlight}
                                            transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                        />
                                    )}
                                    <span className={styles.stepIndicator} aria-hidden="true">
                                        {isDone ? (
                                            <svg
                                                width="12"
                                                height="12"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="3"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        ) : isActive ? (
                                            <span className={styles.radioDot} />
                                        ) : null}
                                    </span>
                                    <span className={styles.stepLabel}>{prompt.label}</span>
                                </li>
                            );
                        })}
                    </ul>
                </motion.div>

                <motion.div className={styles.checklistCard} variants={itemVariants}>
                    <h3>Before You Begin</h3>
                    <ul className={styles.checklist}>
                        {CHECKLIST_ITEMS.map((label) => (
                            <li key={label}>
                                <span className={styles.checkIcon} aria-hidden="true">
                                    <svg
                                        width="11"
                                        height="11"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </span>
                                <span>{label}</span>
                            </li>
                        ))}
                    </ul>
                </motion.div>
            </motion.div>

            <motion.div
                className={styles.rightPanel}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: shouldReduceMotion ? 0 : 0.08, ease: EXPO_EASE }}
            >
                <div className={styles.cameraCard}>
                    <div className={styles.viewfinder}>
                        <video ref={videoRef} playsInline muted className={styles.videoFeed} />

                        {/* Modern SVG Vignette + Animated Progress Ring */}
                        <div className={styles.reticleOverlay} aria-hidden="true">
                            <svg
                                className={styles.reticleSvg}
                                viewBox="0 0 400 300"
                                preserveAspectRatio="xMidYMid slice"
                            >
                                <defs>
                                    <mask id="liveness-oval-mask">
                                        <rect width="400" height="300" fill="white" />
                                        <ellipse cx="200" cy="148" rx="84" ry="108" fill="black" />
                                    </mask>
                                    <linearGradient id="liveness-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#6D28D9" />
                                        <stop offset="50%" stopColor="#A78BFA" />
                                        <stop offset="100%" stopColor="#EC4899" />
                                    </linearGradient>
                                </defs>
                                <rect
                                    width="400"
                                    height="300"
                                    fill="rgba(15, 23, 42, 0.44)"
                                    mask="url(#liveness-oval-mask)"
                                />
                                {/* Subtle perimeter tick ring */}
                                <ellipse
                                    cx="200"
                                    cy="148"
                                    rx="91"
                                    ry="115"
                                    fill="none"
                                    stroke="rgba(255, 255, 255, 0.22)"
                                    strokeWidth="1.5"
                                    strokeDasharray="2 7"
                                />
                                {/* Base oval track */}
                                <ellipse
                                    cx="200"
                                    cy="148"
                                    rx="84"
                                    ry="108"
                                    fill="none"
                                    stroke={
                                        justVerified
                                            ? '#10B981'
                                            : faceDetected
                                              ? 'rgba(255, 255, 255, 0.55)'
                                              : 'rgba(255, 255, 255, 0.3)'
                                    }
                                    strokeWidth={justVerified ? '3.5' : '2.2'}
                                />
                                {/* Progress arc starting at 12 o'clock (only rendered when > 0 to avoid zero-length cap dot) */}
                                {progressRatio > 0 && (
                                    <motion.ellipse
                                        cx="200"
                                        cy="148"
                                        rx="84"
                                        ry="108"
                                        fill="none"
                                        stroke={justVerified || isAllComplete ? '#10B981' : 'url(#liveness-ring-grad)'}
                                        strokeWidth="3.5"
                                        strokeLinecap="round"
                                        transform="rotate(-90 200 148)"
                                        initial={{ pathLength: 0 }}
                                        animate={{ pathLength: progressRatio }}
                                        transition={{ duration: 0.55, ease: SILK_EASE }}
                                    />
                                )}
                            </svg>
                        </div>

                        {/* Directional Side Cues for Turn Left / Turn Right */}
                        <AnimatePresence>
                            {streamReady && activePrompt?.id === 'TURN_LEFT' && !shouldReduceMotion && (
                                <motion.div
                                    key="cue-left"
                                    className={`${styles.sideCue} ${styles.sideCueLeft}`}
                                    initial={{ opacity: 0, x: 8 }}
                                    animate={{ opacity: [0.65, 1, 0.65], x: [0, -6, 0] }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                                    aria-hidden="true"
                                >
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.4"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="15 18 9 12 15 6" />
                                    </svg>
                                </motion.div>
                            )}
                            {streamReady && activePrompt?.id === 'TURN_RIGHT' && !shouldReduceMotion && (
                                <motion.div
                                    key="cue-right"
                                    className={`${styles.sideCue} ${styles.sideCueRight}`}
                                    initial={{ opacity: 0, x: -8 }}
                                    animate={{ opacity: [0.65, 1, 0.65], x: [0, 6, 0] }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                                    aria-hidden="true"
                                >
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.4"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="9 18 15 12 9 6" />
                                    </svg>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className={styles.topHud}>
                            <div className={styles.hudPill}>
                                <span
                                    className={`${styles.statusDot} ${
                                        isAllComplete ? styles.statusDotDone : streamReady ? styles.statusDotActive : ''
                                    }`}
                                    aria-hidden="true"
                                />
                                <span>
                                    {isAllComplete
                                        ? 'Liveness verified'
                                        : streamReady
                                          ? 'Camera active'
                                          : 'Starting camera...'}
                                </span>
                            </div>

                            {streamReady && !isAllComplete && (
                                <div
                                    className={`${styles.hudPill} ${
                                        faceDetected ? styles.hudPillReady : styles.hudPillWarn
                                    }`}
                                >
                                    <span>{faceDetected ? 'Face aligned' : 'Center your face'}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                key="liveness-error"
                                className={styles.errorBanner}
                                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                transition={{ duration: 0.22, ease: SILK_EASE }}
                                role="alert"
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className={styles.errorIcon}
                                    aria-hidden="true"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                                <span className={styles.errorText}>{error}</span>
                                <button
                                    type="button"
                                    className={styles.errorDismiss}
                                    onClick={() => setError(null)}
                                    aria-label="Dismiss message"
                                >
                                    ✕
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className={styles.activePromptBox} aria-live="polite">
                        <AnimatePresence mode="wait">
                            {streamReady && activePrompt ? (
                                <motion.div
                                    key={activePrompt.id}
                                    className={styles.promptContent}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: 0.25, ease: SILK_EASE }}
                                >
                                    <h2 className={styles.promptTitle}>{activePrompt.label}</h2>
                                    <p className={styles.promptHint}>{activePrompt.hint}</p>
                                    <div className={styles.waitingPill}>
                                        <span
                                            className={`${styles.waitingPulse} ${
                                                isSyncing ? styles.waitingPulseSync : ''
                                            }`}
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {isSyncing
                                                ? 'Verifying action...'
                                                : justVerified
                                                  ? 'Step verified!'
                                                  : 'Waiting for action...'}
                                        </span>
                                    </div>
                                </motion.div>
                            ) : streamReady && isAllComplete ? (
                                <motion.div
                                    key="liveness-complete"
                                    className={styles.successPill}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.3, ease: EXPO_EASE }}
                                >
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Verification Complete!</span>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="liveness-init"
                                    className={styles.loadingState}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                    <span className={styles.initSpinner} aria-hidden="true" />
                                    <span>Initializing camera...</span>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
