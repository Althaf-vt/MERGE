import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { CALL_END_REASON_LABELS, CHAT_POLICY } from '../constants/chat.constants';
import type { WebRtcCallState } from '../hooks/use-webrtc-call.hook';
import { getInitials } from '../utils/chat-format.util';
import styles from './chat-call-modal.module.css';
import {
    FlagIcon,
    MicIcon,
    MicOffIcon,
    PhoneIcon,
    PhoneOffIcon,
    VideoIcon,
    VideoOffIcon,
} from './chat-icons.component';

export interface ChatCallModalProps {
    callState: WebRtcCallState;
    onAccept: () => void;
    onDecline: () => void;
    onHangup: () => void;
    onToggleMute: () => void;
    onToggleCamera: () => void;
    onDismissEnded: () => void;
    onReportInCall?: () => void;
}

const formatDuration = (totalSeconds: number): string => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const getStatusLabel = (callState: WebRtcCallState): string => {
    switch (callState.phase) {
        case 'OUTGOING_RINGING':
            return 'Calling...';
        case 'INCOMING_RINGING':
            return callState.callType === 'VIDEO' ? 'Incoming video call' : 'Incoming audio call';
        case 'CONNECTING':
            return 'Connecting...';
        case 'ACTIVE':
            return formatDuration(callState.durationSeconds);
        case 'ENDED':
            return callState.endReason ? CALL_END_REASON_LABELS[callState.endReason] : 'Call ended';
        default:
            return '';
    }
};

export const ChatCallModal = ({
    callState,
    onAccept,
    onDecline,
    onHangup,
    onToggleMute,
    onToggleCamera,
    onDismissEnded,
    onReportInCall,
}: ChatCallModalProps) => {
    const localVideoRef = useRef<HTMLVideoElement | null>(null);
    const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const isOpen = callState.phase !== 'IDLE';
    const isVideoCall = callState.callType === 'VIDEO';

    useEffect(() => {
        if (!isOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen]);

    useEffect(() => {
        if (localVideoRef.current) {
            localVideoRef.current.srcObject = callState.localStream;
        }
    }, [callState.localStream, isVideoCall]);

    useEffect(() => {
        if (isVideoCall && remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = callState.remoteStream;
        }
        if (!isVideoCall && remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = callState.remoteStream;
        }
    }, [callState.remoteStream, isVideoCall]);

    const peerName = callState.peerSummary?.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME;
    const statusText = getStatusLabel(callState);
    const isMediaStageVisible = isVideoCall && callState.phase !== 'INCOMING_RINGING' && callState.phase !== 'ENDED';
    const hasRemoteVideo = isMediaStageVisible && Boolean(callState.remoteStream);
    const isRinging =
        callState.phase === 'OUTGOING_RINGING' ||
        callState.phase === 'INCOMING_RINGING' ||
        callState.phase === 'CONNECTING';

    const btnHover = shouldReduceMotion ? undefined : { scale: 1.07, y: -1 };
    const btnTap = shouldReduceMotion ? undefined : { scale: 0.93 };
    const btnSpring = { type: 'spring' as const, stiffness: 420, damping: 24 };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={`${peerName} call`}>
                    <motion.div
                        className={styles.backdrop}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                    />

                    <motion.div
                        className={`${styles.modalCard} ${isMediaStageVisible ? styles.modalCardVideo : ''} ${
                            hasRemoteVideo ? styles.modalCardVideoLive : ''
                        }`}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
                        transition={
                            shouldReduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }
                        }
                    >
                        <div className={styles.topBar}>
                            <span className={styles.callBadge}>
                                <span
                                    className={`${styles.callBadgeDot} ${
                                        callState.phase === 'ACTIVE'
                                            ? styles.callBadgeDotActive
                                            : isRinging
                                              ? styles.callBadgeDotRinging
                                              : ''
                                    }`}
                                    aria-hidden="true"
                                />
                                <span>{isVideoCall ? 'Video Call' : 'Audio Call'}</span>
                            </span>
                            {onReportInCall && callState.phase !== 'ENDED' && (
                                <motion.button
                                    type="button"
                                    className={styles.reportButton}
                                    onClick={onReportInCall}
                                    aria-label="Report user during call"
                                    whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                >
                                    <FlagIcon size={13} />
                                    <span>Report</span>
                                </motion.button>
                            )}
                        </div>

                        {!isVideoCall && (
                            <audio ref={remoteAudioRef} autoPlay playsInline className={styles.hiddenAudio} />
                        )}

                        {isMediaStageVisible ? (
                            <div className={`${styles.videoStage} ${hasRemoteVideo ? styles.videoStageLive : ''}`}>
                                <video
                                    ref={remoteVideoRef}
                                    autoPlay
                                    playsInline
                                    className={`${styles.remoteVideo} ${!hasRemoteVideo ? styles.remoteVideoHidden : ''}`}
                                />
                                {!hasRemoteVideo && (
                                    <div className={styles.videoWaitingStage}>
                                        <div className={styles.avatarContainer}>
                                            {isRinging && (
                                                <span className={styles.avatarPulseRing} aria-hidden="true" />
                                            )}
                                            <div className={styles.avatarWrap}>
                                                {callState.peerSummary?.profilePhotoUrl ? (
                                                    <img
                                                        src={callState.peerSummary.profilePhotoUrl}
                                                        alt={peerName}
                                                        className={styles.avatarImage}
                                                    />
                                                ) : (
                                                    <span className={styles.avatarFallback}>
                                                        {getInitials(peerName)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <h3 className={styles.peerName}>{peerName}</h3>
                                        <p className={styles.statusText}>{statusText}</p>
                                    </div>
                                )}
                                {callState.localStream && (
                                    <motion.video
                                        ref={localVideoRef}
                                        autoPlay
                                        muted
                                        playsInline
                                        className={styles.localPipVideo}
                                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: SILK_EASE }}
                                    />
                                )}
                                {hasRemoteVideo && (
                                    <>
                                        <div className={styles.videoBottomScrim} aria-hidden="true" />
                                        <div className={styles.videoOverlayInfo}>
                                            <h3 className={styles.peerName}>{peerName}</h3>
                                            <p className={styles.statusText}>{statusText}</p>
                                        </div>
                                    </>
                                )}
                            </div>
                        ) : (
                            <div className={styles.audioStage}>
                                <div className={styles.avatarContainer}>
                                    {isRinging && <span className={styles.avatarPulseRing} aria-hidden="true" />}
                                    <div className={styles.avatarWrap}>
                                        {callState.peerSummary?.profilePhotoUrl ? (
                                            <img
                                                src={callState.peerSummary.profilePhotoUrl}
                                                alt={peerName}
                                                className={styles.avatarImage}
                                            />
                                        ) : (
                                            <span className={styles.avatarFallback}>{getInitials(peerName)}</span>
                                        )}
                                    </div>
                                </div>
                                <h3 className={styles.peerName}>{peerName}</h3>
                                <p className={styles.statusText}>{statusText}</p>
                            </div>
                        )}

                        <div className={styles.controlsRow}>
                            <AnimatePresence mode="wait">
                                {callState.phase === 'INCOMING_RINGING' && (
                                    <motion.div
                                        key="incoming-controls"
                                        className={styles.controlsGroup}
                                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                                    >
                                        <motion.button
                                            type="button"
                                            className={`${styles.controlBtn} ${styles.dangerBtn}`}
                                            onClick={onDecline}
                                            aria-label="Decline call"
                                            whileHover={btnHover}
                                            whileTap={btnTap}
                                            transition={btnSpring}
                                        >
                                            <PhoneOffIcon size={20} />
                                        </motion.button>
                                        <motion.button
                                            type="button"
                                            className={`${styles.controlBtn} ${styles.acceptBtn}`}
                                            onClick={onAccept}
                                            aria-label="Accept call"
                                            whileHover={btnHover}
                                            whileTap={btnTap}
                                            transition={btnSpring}
                                        >
                                            <PhoneIcon size={20} />
                                        </motion.button>
                                    </motion.div>
                                )}

                                {(callState.phase === 'OUTGOING_RINGING' ||
                                    callState.phase === 'CONNECTING' ||
                                    callState.phase === 'ACTIVE') && (
                                    <motion.div
                                        key="active-controls"
                                        className={styles.controlsGroup}
                                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                                    >
                                        <motion.button
                                            type="button"
                                            className={`${styles.controlBtn} ${styles.dangerBtn}`}
                                            onClick={onHangup}
                                            aria-label="End call"
                                            whileHover={btnHover}
                                            whileTap={btnTap}
                                            transition={btnSpring}
                                        >
                                            <PhoneOffIcon size={20} />
                                        </motion.button>

                                        <motion.button
                                            type="button"
                                            className={`${styles.controlBtn} ${callState.isMuted ? styles.controlBtnActive : ''}`}
                                            onClick={onToggleMute}
                                            aria-label={callState.isMuted ? 'Unmute microphone' : 'Mute microphone'}
                                            whileHover={btnHover}
                                            whileTap={btnTap}
                                            transition={btnSpring}
                                        >
                                            {callState.isMuted ? <MicOffIcon size={20} /> : <MicIcon size={20} />}
                                        </motion.button>

                                        {isVideoCall && (
                                            <motion.button
                                                type="button"
                                                className={`${styles.controlBtn} ${callState.isCameraOff ? styles.controlBtnActive : ''}`}
                                                onClick={onToggleCamera}
                                                aria-label={
                                                    callState.isCameraOff ? 'Turn camera on' : 'Turn camera off'
                                                }
                                                whileHover={btnHover}
                                                whileTap={btnTap}
                                                transition={btnSpring}
                                            >
                                                {callState.isCameraOff ? (
                                                    <VideoOffIcon size={20} />
                                                ) : (
                                                    <VideoIcon size={20} />
                                                )}
                                            </motion.button>
                                        )}
                                    </motion.div>
                                )}

                                {callState.phase === 'ENDED' && (
                                    <motion.div
                                        key="ended-controls"
                                        className={styles.controlsGroup}
                                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                                    >
                                        <motion.button
                                            type="button"
                                            className={styles.dismissBtn}
                                            onClick={onDismissEnded}
                                            whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
                                            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                            transition={btnSpring}
                                        >
                                            Close
                                        </motion.button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
