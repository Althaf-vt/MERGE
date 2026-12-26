import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useSubmitLiveSelfieMutation } from '../api/kyc.api';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { getErrorMessage } from '../../../shared/utils/error.util';
import styles from './live-selfie-capture.module.css';
import type { LiveSelfieCaptureProps } from '../types';

const GUIDELINE_ITEMS = [
    {
        label: 'Good Lighting',
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <circle cx="12" cy="12" r="4" />
                <line x1="12" y1="2" x2="12" y2="4" />
                <line x1="12" y1="20" x2="12" y2="22" />
                <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                <line x1="2" y1="12" x2="4" y2="12" />
                <line x1="20" y1="12" x2="22" y2="12" />
                <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
                <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
            </svg>
        ),
    },
    {
        label: 'Eyes Visible',
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
            </svg>
        ),
    },
    {
        label: 'One Person',
        icon: (
            <svg
                width="18"
                height="18"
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
] as const;

const CHECKLIST_ITEMS = [
    'Even, bright lighting',
    'Eyes clearly visible',
    'Looking at camera',
    'No face coverings',
] as const;

export const LiveSelfieCapture: React.FC<LiveSelfieCaptureProps> = ({ onSuccess }) => {
    const shouldReduceMotion = useReducedMotion();
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [stream, setStream] = useState<MediaStream | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isFlashing, setIsFlashing] = useState(false);
    const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [ctaHovered, setCtaHovered] = useState(false);

    const [submitSelfie, { isLoading }] = useSubmitLiveSelfieMutation();

    const startCamera = useCallback(async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
            });

            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = mediaStream;
            setStream(mediaStream);

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err: unknown) {
            console.error('Camera access denied: ', err);
            setError('Camera access is required. Please allow camera permission in your browser.');
        }
    }, []);

    const handleRetryCamera = () => {
        setError(null);
        void startCamera();
    };

    useEffect(() => {
        let isMounted = true;

        const init = async () => {
            try {
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
                });

                if (!isMounted) {
                    mediaStream.getTracks().forEach((track) => track.stop());
                    return;
                }

                streamRef.current = mediaStream;
                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }
            } catch (err: unknown) {
                console.error('Camera access denied: ', err);
                if (isMounted) {
                    setError('Camera access is required. Please allow camera permission in your browser.');
                }
            }
        };

        void init();

        return () => {
            isMounted = false;
            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        };
    }, []);

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleTakePhoto = () => {
        if (!videoRef.current || !canvasRef.current || !stream) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Mirror horizontally to match the live viewfinder preview
        context.save();
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        context.restore();

        setIsFlashing(true);
        setTimeout(() => setIsFlashing(false), 320);

        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    setError('Failed to process image. Please try again.');
                    return;
                }
                const nextUrl = URL.createObjectURL(blob);
                setCapturedBlob(blob);
                setPreviewUrl(nextUrl);
            },
            'image/jpeg',
            0.92,
        );
    };

    const handleRetake = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        setCapturedBlob(null);
        setPreviewUrl(null);
    };

    const handleConfirmUpload = async () => {
        if (!capturedBlob) return;

        const file = new File([capturedBlob], 'live-selfie.jpg', { type: 'image/jpeg' });
        const formData = new FormData();
        formData.append('selfie', file);

        try {
            await submitSelfie(formData).unwrap();
            stream?.getTracks().forEach((t) => t.stop());
            onSuccess();
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Verification failed. Please try again.'));
        }
    };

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

    if (error) {
        return (
            <motion.div
                className={styles.errorCard}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, ease: EXPO_EASE }}
                role="alert"
            >
                <div className={styles.errorMedallion} aria-hidden="true">
                    <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <line x1="12" y1="9" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                </div>
                <h2 className={styles.errorTitle}>Camera Access Needed</h2>
                <p className={styles.errorSubtitle}>{error}</p>
                <motion.button
                    type="button"
                    className={styles.retryBtn}
                    onClick={handleRetryCamera}
                    whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                >
                    Try Again
                </motion.button>
            </motion.div>
        );
    }

    const isPreviewMode = Boolean(previewUrl);

    return (
        <div className={styles.container}>
            <motion.div className={styles.introHeader} variants={leftVariants} initial="hidden" animate="visible">
                <motion.div className={styles.stepPill} variants={itemVariants}>
                    <span className={styles.stepDot} aria-hidden="true" />
                    <span>Step 3 of 5</span>
                </motion.div>

                <motion.h1 className={styles.mainTitle} variants={itemVariants}>
                    Take a Selfie.
                </motion.h1>
                <motion.p className={styles.subtitle} variants={itemVariants}>
                    We'll use this photo to verify your identity and keep MERGE trusted.
                </motion.p>
            </motion.div>

            <motion.div className={styles.guidelinesSection} variants={leftVariants} initial="hidden" animate="visible">
                <motion.h2 className={styles.sectionTitle} variants={itemVariants}>
                    Selfie Guidelines
                </motion.h2>
                <motion.div className={styles.guidelineGrid} variants={itemVariants}>
                    {GUIDELINE_ITEMS.map((item) => (
                        <motion.div
                            key={item.label}
                            className={styles.guideCard}
                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.iconWrapper} aria-hidden="true">
                                {item.icon}
                            </div>
                            <span>{item.label}</span>
                        </motion.div>
                    ))}
                </motion.div>

                <motion.div className={styles.checklistCard} variants={itemVariants}>
                    <h3>Before You Continue</h3>
                    <ul className={styles.checklist}>
                        {CHECKLIST_ITEMS.map((label) => (
                            <li key={label}>
                                <span className={styles.checkIcon} aria-hidden="true">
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
                                </span>
                                <span>{label}</span>
                            </li>
                        ))}
                    </ul>
                </motion.div>

                <motion.div className={styles.securityNote} variants={itemVariants}>
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={styles.securityIcon}
                        aria-hidden="true"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="M9 12l2 2 4-4" />
                    </svg>
                    <span>
                        Your selfie is used only for identity verification and face matching. It is never displayed
                        publicly.
                    </span>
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
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className={`${styles.videoStream} ${isPreviewMode ? styles.videoHidden : ''}`}
                        />

                        <AnimatePresence>
                            {isPreviewMode && previewUrl && (
                                <motion.img
                                    key="captured-preview"
                                    src={previewUrl}
                                    alt="Captured selfie preview"
                                    className={styles.previewImage}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.25, ease: SILK_EASE }}
                                />
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {isFlashing && !shouldReduceMotion && (
                                <motion.div
                                    key="shutter-flash"
                                    className={styles.shutterFlash}
                                    initial={{ opacity: 0.7 }}
                                    animate={{ opacity: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.32, ease: SILK_EASE }}
                                    aria-hidden="true"
                                />
                            )}
                        </AnimatePresence>

                        {/* Modern SVG Vignette + Oval Reticle */}
                        {!isPreviewMode && (
                            <div className={styles.reticleOverlay} aria-hidden="true">
                                <svg
                                    className={styles.reticleSvg}
                                    viewBox="0 0 400 300"
                                    preserveAspectRatio="xMidYMid slice"
                                >
                                    <defs>
                                        <mask id="selfie-oval-mask">
                                            <rect width="400" height="300" fill="white" />
                                            <ellipse cx="200" cy="144" rx="84" ry="108" fill="black" />
                                        </mask>
                                        <linearGradient id="selfie-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#A78BFA" />
                                            <stop offset="50%" stopColor="#FFFFFF" />
                                            <stop offset="100%" stopColor="#F472B6" />
                                        </linearGradient>
                                    </defs>
                                    <rect
                                        width="400"
                                        height="300"
                                        fill="rgba(15, 23, 42, 0.44)"
                                        mask="url(#selfie-oval-mask)"
                                    />
                                    <ellipse
                                        cx="200"
                                        cy="144"
                                        rx="84"
                                        ry="108"
                                        fill="none"
                                        stroke={stream ? 'url(#selfie-ring-grad)' : 'rgba(255, 255, 255, 0.45)'}
                                        strokeWidth="2.5"
                                    />
                                </svg>
                            </div>
                        )}

                        {/* Top Floating Status Pill */}
                        <div className={styles.topHud}>
                            <div className={styles.hudPill}>
                                <span
                                    className={`${styles.statusDot} ${
                                        isPreviewMode ? styles.statusDotCaptured : stream ? styles.statusDotActive : ''
                                    }`}
                                    aria-hidden="true"
                                />
                                <span>
                                    {isPreviewMode
                                        ? 'Photo captured'
                                        : stream
                                          ? 'Camera active'
                                          : 'Connecting camera...'}
                                </span>
                            </div>
                        </div>

                        {/* Waiting for Camera Placeholder */}
                        {!stream && !isPreviewMode && (
                            <div className={styles.cameraPlaceholder}>
                                <div className={styles.cameraIconCircle} aria-hidden="true">
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6D28D9"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                </div>
                                <h3>Allow Camera Access</h3>
                                <p>We need access to your camera to take a quick verification selfie.</p>
                            </div>
                        )}

                        {/* Bottom Floating Guidance Pill */}
                        <AnimatePresence mode="wait">
                            {stream && !isPreviewMode && (
                                <motion.div
                                    key="live-hint"
                                    className={styles.bottomHintPill}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.25, ease: SILK_EASE }}
                                >
                                    Center your face inside the oval
                                </motion.div>
                            )}
                            {isPreviewMode && (
                                <motion.div
                                    key="preview-hint"
                                    className={styles.bottomHintPill}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.25, ease: SILK_EASE }}
                                >
                                    {isLoading
                                        ? 'Verifying your selfie...'
                                        : 'Make sure your face is clear and well-lit'}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                    </div>

                    <AnimatePresence mode="wait">
                        {isPreviewMode ? (
                            <motion.div
                                key="preview-actions"
                                className={styles.previewActionRow}
                                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.22, ease: SILK_EASE }}
                            >
                                <motion.button
                                    type="button"
                                    onClick={handleRetake}
                                    disabled={isLoading}
                                    className={styles.secondaryBtn}
                                    whileHover={isLoading || shouldReduceMotion ? undefined : { y: -1 }}
                                    whileTap={isLoading || shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                                >
                                    Retake
                                </motion.button>

                                <motion.button
                                    type="button"
                                    onClick={handleConfirmUpload}
                                    disabled={isLoading}
                                    className={styles.primaryBtn}
                                    onMouseEnter={() => setCtaHovered(true)}
                                    onMouseLeave={() => setCtaHovered(false)}
                                    whileHover={isLoading || shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                                    whileTap={isLoading || shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                                >
                                    <span>{isLoading ? 'Verifying Selfie...' : 'Use This Photo'}</span>
                                    {!isLoading && (
                                        <motion.span
                                            className={styles.btnArrow}
                                            animate={shouldReduceMotion ? undefined : { x: ctaHovered ? 4 : 0 }}
                                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                            aria-hidden="true"
                                        >
                                            <svg
                                                width="16"
                                                height="16"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M5 12h14M12 5l7 7-7 7" />
                                            </svg>
                                        </motion.span>
                                    )}
                                </motion.button>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="capture-action"
                                className={styles.actionRow}
                                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.22, ease: SILK_EASE }}
                            >
                                <motion.button
                                    type="button"
                                    onClick={handleTakePhoto}
                                    className={styles.primaryBtn}
                                    disabled={!stream}
                                    whileHover={!stream || shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                                    whileTap={!stream || shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                                >
                                    <svg
                                        width="17"
                                        height="17"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                    <span>Take Photo</span>
                                </motion.button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </div>
    );
};
