import { useCallback, useEffect, useRef, useState } from 'react';
import type {
    CallAcceptedPayload,
    CallActionSocketPayload,
    CallCallerSummaryDto,
    CallEndReason,
    CallEndedPayload,
    CallIceCandidatePayload,
    CallIceCandidateSocketPayload,
    CallIncomingPayload,
    CallRingingPayload,
    CallSdpPayload,
    CallSdpSignalSocketPayload,
    CallSessionResponseDto,
    CallType,
    ChatSocketAck,
    IceServerDto,
    InitiateCallSocketPayload,
} from '../types/chat.types';

export type WebRtcCallPhase = 'IDLE' | 'OUTGOING_RINGING' | 'INCOMING_RINGING' | 'CONNECTING' | 'ACTIVE' | 'ENDED';

export interface WebRtcCallState {
    phase: WebRtcCallPhase;
    callId: string | null;
    conversationId: string | null;
    callType: CallType | null;
    peerSummary: CallCallerSummaryDto | null;
    isMuted: boolean;
    isCameraOff: boolean;
    durationSeconds: number;
    endReason: CallEndReason | null;
    errorMessage: string | null;
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
}

export interface StartWebRtcCallParams {
    conversationId: string;
    callType: CallType;
    peerSummary: CallCallerSummaryDto;
}

export interface UseWebRtcCallOptions {
    initiateCall: (payload: InitiateCallSocketPayload) => Promise<ChatSocketAck<CallSessionResponseDto>>;
    acceptCall: (payload: CallActionSocketPayload) => Promise<ChatSocketAck<CallSessionResponseDto>>;
    declineCall: (payload: CallActionSocketPayload) => Promise<ChatSocketAck<CallSessionResponseDto>>;
    endCall: (payload: CallActionSocketPayload) => Promise<ChatSocketAck<CallSessionResponseDto>>;
    sendCallOffer: (payload: CallSdpSignalSocketPayload) => Promise<ChatSocketAck>;
    sendCallAnswer: (payload: CallSdpSignalSocketPayload) => Promise<ChatSocketAck>;
    sendCallIceCandidate: (payload: CallIceCandidateSocketPayload) => Promise<ChatSocketAck>;
    fallbackIceServers?: IceServerDto[];
    onCallError?: (message: string) => void;
}

export interface UseWebRtcCallResult {
    callState: WebRtcCallState;
    startCall: (params: StartWebRtcCallParams) => Promise<void>;
    acceptIncomingCall: () => Promise<void>;
    declineIncomingCall: () => Promise<void>;
    hangupCall: () => Promise<void>;
    toggleMute: () => void;
    toggleCamera: () => void;
    dismissEndedCall: () => void;
    handleCallRinging: (payload: CallRingingPayload) => void;
    handleCallIncoming: (payload: CallIncomingPayload) => void;
    handleCallAccepted: (payload: CallAcceptedPayload) => void;
    handleCallOffer: (payload: CallSdpPayload) => void;
    handleCallAnswer: (payload: CallSdpPayload) => void;
    handleCallIceCandidate: (payload: CallIceCandidatePayload) => void;
    handleCallEnded: (payload: CallEndedPayload) => void;
}

const INITIAL_CALL_STATE: WebRtcCallState = {
    phase: 'IDLE',
    callId: null,
    conversationId: null,
    callType: null,
    peerSummary: null,
    isMuted: false,
    isCameraOff: false,
    durationSeconds: 0,
    endReason: null,
    errorMessage: null,
    localStream: null,
    remoteStream: null,
};

const toRtcIceServers = (servers: IceServerDto[]): RTCIceServer[] =>
    servers.map((server) => ({
        urls: server.urls,
        ...(server.username ? { username: server.username } : {}),
        ...(server.credential ? { credential: server.credential } : {}),
    }));

export const useWebRtcCall = (options: UseWebRtcCallOptions): UseWebRtcCallResult => {
    const {
        initiateCall,
        acceptCall,
        declineCall,
        endCall,
        sendCallOffer,
        sendCallAnswer,
        sendCallIceCandidate,
        fallbackIceServers = [],
        onCallError,
    } = options;

    const [callState, setCallState] = useState<WebRtcCallState>(INITIAL_CALL_STATE);

    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
    const activeCallIdRef = useRef<string | null>(null);
    const offerAppliedCallIdRef = useRef<string | null>(null);
    const answerAppliedCallIdRef = useRef<string | null>(null);
    const iceServersRef = useRef<IceServerDto[]>(fallbackIceServers);

    useEffect(() => {
        if (fallbackIceServers.length > 0 && iceServersRef.current.length === 0) {
            iceServersRef.current = fallbackIceServers;
        }
    }, [fallbackIceServers]);

    const cleanupMediaAndPeer = useCallback(() => {
        if (peerConnectionRef.current) {
            peerConnectionRef.current.onicecandidate = null;
            peerConnectionRef.current.ontrack = null;
            peerConnectionRef.current.onconnectionstatechange = null;
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }

        if (localStreamRef.current) {
            for (const track of localStreamRef.current.getTracks()) {
                track.stop();
            }
            localStreamRef.current = null;
        }

        pendingIceCandidatesRef.current = [];
        activeCallIdRef.current = null;
        offerAppliedCallIdRef.current = null;
        answerAppliedCallIdRef.current = null;
    }, []);

    useEffect(() => () => cleanupMediaAndPeer(), [cleanupMediaAndPeer]);

    useEffect(() => {
        if (callState.phase !== 'ACTIVE') {
            return;
        }

        const intervalId = window.setInterval(() => {
            setCallState((prev) =>
                prev.phase === 'ACTIVE' ? { ...prev, durationSeconds: prev.durationSeconds + 1 } : prev,
            );
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [callState.phase]);

    const acquireLocalMedia = useCallback(async (callType: CallType): Promise<MediaStream> => {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('Media devices are not supported in this browser.');
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: callType === 'VIDEO',
            });
            localStreamRef.current = stream;
            return stream;
        } catch (error: unknown) {
            if (
                callType === 'VIDEO' &&
                error instanceof DOMException &&
                (error.name === 'NotReadableError' ||
                    error.name === 'NotFoundError' ||
                    error.name === 'OverconstrainedError')
            ) {
                const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: false,
                });
                localStreamRef.current = audioOnlyStream;
                return audioOnlyStream;
            }
            throw error;
        }
    }, []);

    const flushPendingIceCandidates = useCallback(async (pc: RTCPeerConnection): Promise<void> => {
        const queued = pendingIceCandidatesRef.current;
        pendingIceCandidatesRef.current = [];

        for (const candidate of queued) {
            try {
                await pc.addIceCandidate(candidate);
            } catch {
                // Ignore stale ICE candidates that fail after negotiation state changes.
            }
        }
    }, []);

    const createPeerConnection = useCallback(
        (callId: string, iceServers: IceServerDto[]): RTCPeerConnection => {
            if (peerConnectionRef.current) {
                peerConnectionRef.current.close();
            }

            const resolvedServers = iceServers.length > 0 ? iceServers : fallbackIceServers;
            const pc = new RTCPeerConnection({
                iceServers: toRtcIceServers(resolvedServers),
            });

            if (localStreamRef.current) {
                for (const track of localStreamRef.current.getTracks()) {
                    pc.addTrack(track, localStreamRef.current);
                }
            }

            pc.onicecandidate = (event) => {
                if (!event.candidate || activeCallIdRef.current !== callId) {
                    return;
                }
                void sendCallIceCandidate({
                    callId,
                    candidate: event.candidate.candidate,
                    sdpMid: event.candidate.sdpMid,
                    sdpMLineIndex: event.candidate.sdpMLineIndex,
                });
            };

            pc.ontrack = (event) => {
                const remoteStream = event.streams[0] ?? new MediaStream([event.track]);
                setCallState((prev) => ({
                    ...prev,
                    remoteStream,
                }));
            };

            pc.onconnectionstatechange = () => {
                if (pc.connectionState === 'connected') {
                    setCallState((prev) => (prev.phase === 'CONNECTING' ? { ...prev, phase: 'ACTIVE' } : prev));
                }
            };

            peerConnectionRef.current = pc;
            return pc;
        },
        [fallbackIceServers, sendCallIceCandidate],
    );

    const startCall = useCallback(
        async ({ conversationId, callType, peerSummary }: StartWebRtcCallParams): Promise<void> => {
            if (activeCallIdRef.current) {
                onCallError?.('A call is already in progress.');
                return;
            }

            try {
                const stream = await acquireLocalMedia(callType);
                setCallState({
                    ...INITIAL_CALL_STATE,
                    phase: 'OUTGOING_RINGING',
                    conversationId,
                    callType,
                    peerSummary,
                    localStream: stream,
                });

                const ack = await initiateCall({ conversationId, callType });
                if (!ack.ok || !ack.data) {
                    const message = ack.error || 'Unable to start call.';
                    cleanupMediaAndPeer();
                    setCallState(INITIAL_CALL_STATE);
                    onCallError?.(message);
                    return;
                }

                activeCallIdRef.current = ack.data.callId;
                setCallState((prev) => ({
                    ...prev,
                    callId: ack.data?.callId ?? prev.callId,
                }));
            } catch (error: unknown) {
                cleanupMediaAndPeer();
                setCallState(INITIAL_CALL_STATE);
                onCallError?.(
                    error instanceof Error ? error.message : 'Microphone or camera permission is required to call.',
                );
            }
        },
        [acquireLocalMedia, cleanupMediaAndPeer, initiateCall, onCallError],
    );

    const acceptIncomingCall = useCallback(async (): Promise<void> => {
        const currentCallId = activeCallIdRef.current ?? callState.callId;
        const currentCallType = callState.callType;
        if (!currentCallId || !currentCallType) {
            return;
        }

        try {
            const stream = await acquireLocalMedia(currentCallType);
            setCallState((prev) => ({
                ...prev,
                phase: 'CONNECTING',
                localStream: stream,
            }));

            const ack = await acceptCall({ callId: currentCallId });
            if (!ack.ok) {
                cleanupMediaAndPeer();
                setCallState(INITIAL_CALL_STATE);
                onCallError?.(ack.error || 'Unable to accept call.');
            }
        } catch (error: unknown) {
            console.error('[WebRTC] acceptIncomingCall failed:', error);
            await declineCall({ callId: currentCallId });
            cleanupMediaAndPeer();
            setCallState(INITIAL_CALL_STATE);
            onCallError?.(
                error instanceof Error ? error.message : 'Microphone or camera permission is required to answer.',
            );
        }
    }, [
        acceptCall,
        acquireLocalMedia,
        callState.callId,
        callState.callType,
        cleanupMediaAndPeer,
        declineCall,
        onCallError,
    ]);

    const declineIncomingCall = useCallback(async (): Promise<void> => {
        const currentCallId = activeCallIdRef.current ?? callState.callId;
        cleanupMediaAndPeer();
        setCallState(INITIAL_CALL_STATE);

        if (currentCallId) {
            await declineCall({ callId: currentCallId });
        }
    }, [callState.callId, cleanupMediaAndPeer, declineCall]);

    const hangupCall = useCallback(async (): Promise<void> => {
        const currentCallId = activeCallIdRef.current ?? callState.callId;
        cleanupMediaAndPeer();
        setCallState(INITIAL_CALL_STATE);

        if (currentCallId) {
            await endCall({ callId: currentCallId });
        }
    }, [callState.callId, cleanupMediaAndPeer, endCall]);

    const toggleMute = useCallback(() => {
        const stream = localStreamRef.current;
        if (!stream) {
            return;
        }

        setCallState((prev) => {
            const nextMuted = !prev.isMuted;
            for (const track of stream.getAudioTracks()) {
                track.enabled = !nextMuted;
            }
            return { ...prev, isMuted: nextMuted };
        });
    }, []);

    const toggleCamera = useCallback(() => {
        const stream = localStreamRef.current;
        if (!stream) {
            return;
        }

        setCallState((prev) => {
            const nextCameraOff = !prev.isCameraOff;
            for (const track of stream.getVideoTracks()) {
                track.enabled = !nextCameraOff;
            }
            return { ...prev, isCameraOff: nextCameraOff };
        });
    }, []);

    const dismissEndedCall = useCallback(() => {
        cleanupMediaAndPeer();
        setCallState(INITIAL_CALL_STATE);
    }, [cleanupMediaAndPeer]);

    const handleCallRinging = useCallback((payload: CallRingingPayload) => {
        activeCallIdRef.current = payload.callId;
        iceServersRef.current = payload.iceServers;
        setCallState((prev) => ({
            ...prev,
            callId: payload.callId,
            conversationId: payload.conversationId,
            callType: payload.callType,
        }));
    }, []);

    const handleCallIncoming = useCallback((payload: CallIncomingPayload) => {
        if (activeCallIdRef.current && activeCallIdRef.current !== payload.callId) {
            return;
        }

        activeCallIdRef.current = payload.callId;
        setCallState({
            ...INITIAL_CALL_STATE,
            phase: 'INCOMING_RINGING',
            callId: payload.callId,
            conversationId: payload.conversationId,
            callType: payload.callType,
            peerSummary: payload.callerSummary,
        });
    }, []);

    const handleCallAccepted = useCallback(
        (payload: CallAcceptedPayload) => {
            if (
                activeCallIdRef.current === payload.callId &&
                peerConnectionRef.current &&
                peerConnectionRef.current.signalingState !== 'closed'
            ) {
                return;
            }

            activeCallIdRef.current = payload.callId;
            iceServersRef.current = payload.iceServers;

            setCallState((prev) => ({
                ...prev,
                phase: 'CONNECTING',
                callId: payload.callId,
            }));

            const pc = createPeerConnection(payload.callId, payload.iceServers);
            void (async () => {
                try {
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    if (offer.sdp) {
                        await sendCallOffer({ callId: payload.callId, sdp: offer.sdp });
                    }
                } catch (error: unknown) {
                    console.error('[WebRTC] handleCallAccepted failed:', error);
                    onCallError?.(error instanceof Error ? error.message : 'Failed to negotiate call connection.');
                    await hangupCall();
                }
            })();
        },
        [createPeerConnection, hangupCall, onCallError, sendCallOffer],
    );

    const handleCallOffer = useCallback(
        (payload: CallSdpPayload) => {
            if (activeCallIdRef.current !== payload.callId || offerAppliedCallIdRef.current === payload.callId) {
                return;
            }
            if (peerConnectionRef.current && peerConnectionRef.current.signalingState !== 'closed') {
                return;
            }
            offerAppliedCallIdRef.current = payload.callId;

            const pc = createPeerConnection(payload.callId, iceServersRef.current);
            void (async () => {
                try {
                    await pc.setRemoteDescription({ type: 'offer', sdp: payload.sdp });
                    await flushPendingIceCandidates(pc);
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    if (answer.sdp) {
                        await sendCallAnswer({ callId: payload.callId, sdp: answer.sdp });
                    }
                    setCallState((prev) => ({
                        ...prev,
                        phase: 'ACTIVE',
                    }));
                } catch (error: unknown) {
                    console.error('[WebRTC] handleCallOffer failed:', error);
                    onCallError?.(error instanceof Error ? error.message : 'Failed to answer incoming call.');
                    await hangupCall();
                }
            })();
        },
        [createPeerConnection, flushPendingIceCandidates, hangupCall, onCallError, sendCallAnswer],
    );

    const handleCallAnswer = useCallback(
        (payload: CallSdpPayload) => {
            const pc = peerConnectionRef.current;
            if (
                !pc ||
                activeCallIdRef.current !== payload.callId ||
                answerAppliedCallIdRef.current === payload.callId ||
                pc.signalingState !== 'have-local-offer'
            ) {
                return;
            }
            answerAppliedCallIdRef.current = payload.callId;

            void (async () => {
                try {
                    await pc.setRemoteDescription({ type: 'answer', sdp: payload.sdp });
                    await flushPendingIceCandidates(pc);
                    setCallState((prev) => ({
                        ...prev,
                        phase: 'ACTIVE',
                    }));
                } catch (error: unknown) {
                    console.error('[WebRTC] handleCallAnswer failed:', error);
                    onCallError?.(error instanceof Error ? error.message : 'Failed to complete call connection.');
                    await hangupCall();
                }
            })();
        },
        [flushPendingIceCandidates, hangupCall, onCallError],
    );

    const handleCallIceCandidate = useCallback((payload: CallIceCandidatePayload) => {
        if (activeCallIdRef.current !== payload.callId) {
            return;
        }

        const candidateInit: RTCIceCandidateInit = {
            candidate: payload.candidate,
            sdpMid: payload.sdpMid ?? undefined,
            sdpMLineIndex: payload.sdpMLineIndex ?? undefined,
        };

        const pc = peerConnectionRef.current;
        if (pc && pc.remoteDescription) {
            void pc.addIceCandidate(candidateInit).catch(() => {
                // Ignore stale ICE candidates.
            });
            return;
        }

        pendingIceCandidatesRef.current.push(candidateInit);
    }, []);

    const handleCallEnded = useCallback(
        (payload: CallEndedPayload) => {
            if (activeCallIdRef.current && activeCallIdRef.current !== payload.callId) {
                return;
            }

            cleanupMediaAndPeer();
            setCallState((prev) =>
                prev.phase === 'IDLE'
                    ? prev
                    : {
                          ...prev,
                          phase: 'ENDED',
                          callId: payload.callId,
                          conversationId: payload.conversationId,
                          durationSeconds: payload.durationSeconds,
                          endReason: payload.reason,
                          localStream: null,
                          remoteStream: null,
                      },
            );
        },
        [cleanupMediaAndPeer],
    );

    return {
        callState,
        startCall,
        acceptIncomingCall,
        declineIncomingCall,
        hangupCall,
        toggleMute,
        toggleCamera,
        dismissEndedCall,
        handleCallRinging,
        handleCallIncoming,
        handleCallAccepted,
        handleCallOffer,
        handleCallAnswer,
        handleCallIceCandidate,
        handleCallEnded,
    };
};
