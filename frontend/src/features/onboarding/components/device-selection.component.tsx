import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppDispatch } from '../../../app/hooks';
import { useCancelSessionMutation, useGenerateSessionMutation } from '../api/handoff.api';
import { io, type Socket } from 'socket.io-client';
import { setKycStep } from '../slices/kyc.slice';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { isMobileDevice } from '../../../shared/utils/device.util';
import styles from './device-selection.module.css';
import QRCode from 'react-qr-code';

export const DeviceSelection = () => {
    const dispatch = useAppDispatch();
    const shouldReduceMotion = useReducedMotion();
    const [generateSession, { isLoading }] = useGenerateSessionMutation();
    const [cancelSession] = useCancelSessionMutation();

    const [mode, setMode] = useState<'SELECTION' | 'QR_WAITING'>('SELECTION');
    const [sessionData, setSessionData] = useState<{ id: string; url: string } | null>(null);
    const [socketStatus, setSocketStatus] = useState<string>('Waiting for phone connection...');
    const [primaryHovered, setPrimaryHovered] = useState(false);

    useEffect(() => {
        if (mode === 'SELECTION' && isMobileDevice()) {
            dispatch(setKycStep('LIVE_SELFIE'));
        }
    }, [mode, dispatch]);

    useEffect(() => {
        let socket: Socket;

        if (mode === 'QR_WAITING' && sessionData) {
            // Connect to the NestJs Websocket Gateway
            const backendUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '') || '';
            socket = io(backendUrl, { withCredentials: true });

            // Join the private session room
            socket.emit('join-handoff-room', sessionData.id);

            // listen for real-time updates from the mobile phone
            socket.on('handoff-status-update', (data: { status: string }) => {
                if (data.status === 'PHONE_CONNECTED') {
                    setSocketStatus('Phone connected! Complete the step on your mobile screen.');
                } else if (data.status === 'COMPLETED') {
                    // Mobile finished, auto advance the desktop ui
                    dispatch(setKycStep('REVIEW_VERIFICATION'));
                }
            });
        }

        return () => {
            if (socket) socket.disconnect();
        };
    }, [mode, sessionData, dispatch]);

    const handleMobileSelect = async () => {
        try {
            const res = await generateSession().unwrap();
            if (res.data) {
                setSessionData({ id: res.data.sessionId, url: res.data.qrCodeUrl });
                setMode('QR_WAITING');
            }
        } catch (err: unknown) {
            console.error(
                'Failed to generate handoff session',
                getErrorMessage(err, 'Failed to generate handoff session'),
            );
        }
    };

    const handleCancel = async () => {
        if (sessionData) await cancelSession(sessionData.id);
        setMode('SELECTION');
        setSessionData(null);
        setSocketStatus('Waiting for phone connection...');
    };

    return (
        <AnimatePresence mode="wait">
            {mode === 'QR_WAITING' && sessionData ? (
                <motion.div
                    key="qr-waiting"
                    className={styles.qrWrapper}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
                    transition={{ duration: 0.35, ease: EXPO_EASE }}
                >
                    <div className={styles.qrModal}>
                        <motion.button
                            type="button"
                            onClick={handleCancel}
                            className={styles.closeBtn}
                            aria-label="Back to camera selection"
                            whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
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
                                aria-hidden="true"
                            >
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </motion.button>

                        <div className={styles.qrHeaderIcon} aria-hidden="true">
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
                                <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                                <line x1="12" y1="18" x2="12.01" y2="18" />
                            </svg>
                        </div>

                        <h2 className={styles.qrTitle}>Continue on Your Phone</h2>
                        <p className={styles.qrSubtitle}>
                            Scan this QR code with your phone camera to finish selfie and liveness verification.
                        </p>

                        <div className={styles.qrContainerWrapper}>
                            <div className={styles.qrContainer}>
                                <QRCode value={sessionData.url} size={156} />
                            </div>
                        </div>

                        <div className={styles.instructionSteps}>
                            <div className={styles.stepCard}>
                                <span className={styles.stepNumber}>1</span>
                                <p>Open phone camera</p>
                            </div>
                            <div className={styles.stepCard}>
                                <span className={styles.stepNumber}>2</span>
                                <p>Scan the QR code</p>
                            </div>
                            <div className={styles.stepCard}>
                                <span className={styles.stepNumber}>3</span>
                                <p>Complete on phone</p>
                            </div>
                        </div>

                        <div className={styles.statusBox} role="status" aria-live="polite">
                            <span className={styles.pulseDot} aria-hidden="true" />
                            <span>{socketStatus}</span>
                        </div>
                    </div>
                </motion.div>
            ) : (
                <motion.div
                    key="camera-selection"
                    className={styles.selectionWrapper}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.985 }}
                    transition={{ duration: 0.45, ease: EXPO_EASE }}
                >
                    <div className={styles.headerArea}>
                        <div className={styles.stepPill}>
                            <span className={styles.stepDot} aria-hidden="true" />
                            <span>Step 2 of 5</span>
                        </div>
                        <h2 className={styles.title}>Camera Selection</h2>
                        <p className={styles.subtitle}>
                            Choose the camera you'd like to use for selfie and liveness verification.
                        </p>
                    </div>

                    <div className={styles.cardsContainer}>
                        {/* Desktop Option */}
                        <motion.div
                            className={styles.deviceCard}
                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.cardTopRow}>
                                <div className={styles.cardIcon} aria-hidden="true">
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#374151"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                                        <line x1="8" y1="21" x2="16" y2="21" />
                                        <line x1="12" y1="17" x2="12" y2="21" />
                                    </svg>
                                </div>
                                <div className={styles.availabilityBadge}>
                                    <svg
                                        width="12"
                                        height="12"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Camera Available</span>
                                </div>
                            </div>

                            <div className={styles.cardContent}>
                                <h3>Use This Device</h3>
                                <p>Use your current camera to complete selfie and liveness verification.</p>
                            </div>

                            <motion.button
                                type="button"
                                onClick={() => dispatch(setKycStep('LIVE_SELFIE'))}
                                className={styles.secondaryBtn}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                            >
                                <span>Continue on This Device</span>
                            </motion.button>
                        </motion.div>

                        {/* Mobile Option (Recommended) */}
                        <motion.div
                            className={`${styles.deviceCard} ${styles.recommendedCard}`}
                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.cardTopRow}>
                                <div className={styles.cardIconMobile} aria-hidden="true">
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6D28D9"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                                        <line x1="12" y1="18" x2="12.01" y2="18" />
                                    </svg>
                                </div>
                                <span className={styles.recommendedBadge}>Recommended</span>
                            </div>

                            <div className={styles.cardContent}>
                                <h3>Use My Phone</h3>
                                <p>Continue verification using your smartphone camera for the clearest capture.</p>
                            </div>

                            <motion.button
                                type="button"
                                onClick={handleMobileSelect}
                                className={styles.primaryBtn}
                                disabled={isLoading}
                                onMouseEnter={() => setPrimaryHovered(true)}
                                onMouseLeave={() => setPrimaryHovered(false)}
                                whileHover={isLoading || shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                                whileTap={isLoading || shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                            >
                                <span>{isLoading ? 'Preparing QR code...' : 'Use Phone Camera'}</span>
                                {!isLoading && (
                                    <motion.span
                                        className={styles.btnArrow}
                                        animate={shouldReduceMotion ? undefined : { x: primaryHovered ? 4 : 0 }}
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
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
