import { CallIceCandidateDto, CallSdpSignalDto } from '../dtos/chat-call.dto';
import { CallIceCandidatePayload, CallSdpPayload } from '../interfaces/call-realtime-notifier.interface';

export class CallSignalingPayloadMapper {
  public static toSdpPayload(fromUserId: string, dto: CallSdpSignalDto): CallSdpPayload {
    return {
      callId: dto.callId,
      fromUserId,
      sdp: dto.sdp,
    };
  }

  public static toIceCandidatePayload(fromUserId: string, dto: CallIceCandidateDto): CallIceCandidatePayload {
    return {
      callId: dto.callId,
      fromUserId,
      candidate: dto.candidate,
      sdpMid: dto.sdpMid,
      sdpMLineIndex: dto.sdpMLineIndex,
    };
  }
}
