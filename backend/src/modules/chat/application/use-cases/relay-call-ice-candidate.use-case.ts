import { Inject, Injectable } from '@nestjs/common';
import { CallIceCandidateDto } from '../dtos/chat-call.dto';
import { CALL_SIGNALING_NOTIFIER, ICallSignalingNotifier } from '../interfaces/call-realtime-notifier.interface';
import { CALL_SIGNAL_PEER_RESOLVER, ICallSignalPeerResolver } from '../interfaces/call-signal-peer-resolver.interface';
import { IRelayCallIceCandidateUseCase } from '../interfaces/chat-call.use-cases.interface';
import { CallSignalingPayloadMapper } from '../mappers/call-signaling-payload.mapper';

@Injectable()
export class RelayCallIceCandidateUseCase implements IRelayCallIceCandidateUseCase {
  constructor(
    @Inject(CALL_SIGNAL_PEER_RESOLVER) private readonly _peerResolver: ICallSignalPeerResolver,
    @Inject(CALL_SIGNALING_NOTIFIER) private readonly _signalingNotifier: ICallSignalingNotifier,
  ) {}

  async execute(senderId: string, dto: CallIceCandidateDto): Promise<void> {
    const peerId = await this._peerResolver.resolvePeerId(dto.callId, senderId);
    this._signalingNotifier.notifyCallIceCandidate(
      peerId,
      CallSignalingPayloadMapper.toIceCandidatePayload(senderId, dto),
    );
  }
}
