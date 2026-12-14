import { useEffect, useRef } from 'react';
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

    const isVideoCall = callState.callType === 'VIDEO';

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

    if (callState.phase === 'IDLE') {
        return null;
    }

    const peerName = callState.peerSummary?.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME;
    const statusText = getStatusLabel(callState);
    const isMediaStageVisible = isVideoCall && callState.phase !== 'INCOMING_RINGING' && callState.phase !== 'ENDED';

    return (
        <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label={`${peerName} call`}>
            <div className={`${styles.modalCard} ${isMediaStageVisible ? styles.modalCardVideo : ''}`}>
                <div className={styles.topBar}>
                    <span className={styles.callBadge}>{isVideoCall ? 'Video Call' : 'Audio Call'}</span>
                    {onReportInCall && callState.phase !== 'ENDED' && (
                        <button
                            type="button"
                            className={styles.reportButton}
                            onClick={onReportInCall}
                            aria-label="Report user during call"
                        >
                            <FlagIcon size={13} />
                            <span>Report</span>
                        </button>
                    )}
                </div>

                {!isVideoCall && <audio ref={remoteAudioRef} autoPlay playsInline className={styles.hiddenAudio} />}

                {isMediaStageVisible ? (
                    <div className={styles.videoStage}>
                        <video ref={remoteVideoRef} autoPlay playsInline className={styles.remoteVideo} />
                        {callState.localStream && (
                            <video ref={localVideoRef} autoPlay muted playsInline className={styles.localPipVideo} />
                        )}
                        <div className={styles.videoOverlayInfo}>
                            <h3 className={styles.peerName}>{peerName}</h3>
                            <p className={styles.statusText}>{statusText}</p>
                        </div>
                    </div>
                ) : (
                    <div className={styles.audioStage}>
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
                        <h3 className={styles.peerName}>{peerName}</h3>
                        <p className={styles.statusText}>{statusText}</p>
                    </div>
                )}

                <div className={styles.controlsRow}>
                    {callState.phase === 'INCOMING_RINGING' && (
                        <>
                            <button
                                type="button"
                                className={`${styles.controlBtn} ${styles.dangerBtn}`}
                                onClick={onDecline}
                                aria-label="Decline call"
                                title="Decline"
                            >
                                <PhoneOffIcon size={20} />
                            </button>
                            <button
                                type="button"
                                className={`${styles.controlBtn} ${styles.acceptBtn}`}
                                onClick={onAccept}
                                aria-label="Accept call"
                                title="Accept"
                            >
                                <PhoneIcon size={20} />
                            </button>
                        </>
                    )}

                    {(callState.phase === 'OUTGOING_RINGING' ||
                        callState.phase === 'CONNECTING' ||
                        callState.phase === 'ACTIVE') && (
                        <>
                            <button
                                type="button"
                                className={`${styles.controlBtn} ${callState.isMuted ? styles.controlBtnActive : ''}`}
                                onClick={onToggleMute}
                                aria-label={callState.isMuted ? 'Unmute microphone' : 'Mute microphone'}
                                title={callState.isMuted ? 'Unmute' : 'Mute'}
                            >
                                {callState.isMuted ? <MicOffIcon size={20} /> : <MicIcon size={20} />}
                            </button>

                            {isVideoCall && (
                                <button
                                    type="button"
                                    className={`${styles.controlBtn} ${callState.isCameraOff ? styles.controlBtnActive : ''}`}
                                    onClick={onToggleCamera}
                                    aria-label={callState.isCameraOff ? 'Turn camera on' : 'Turn camera off'}
                                    title={callState.isCameraOff ? 'Camera on' : 'Camera off'}
                                >
                                    {callState.isCameraOff ? <VideoOffIcon size={20} /> : <VideoIcon size={20} />}
                                </button>
                            )}

                            <button
                                type="button"
                                className={`${styles.controlBtn} ${styles.dangerBtn}`}
                                onClick={onHangup}
                                aria-label="End call"
                                title="End call"
                            >
                                <PhoneOffIcon size={20} />
                            </button>
                        </>
                    )}

                    {callState.phase === 'ENDED' && (
                        <button type="button" className={styles.dismissBtn} onClick={onDismissEnded}>
                            Close
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
