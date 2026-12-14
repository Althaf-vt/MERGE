import { Inject, Injectable } from '@nestjs/common';
import { CallSdpSignalDto } from '../dtos/chat-call.dto';
import { CALL_SIGNALING_NOTIFIER, ICallSignalingNotifier } from '../interfaces/call-realtime-notifier.interface';
import { CALL_SIGNAL_PEER_RESOLVER, ICallSignalPeerResolver } from '../interfaces/call-signal-peer-resolver.interface';
import { IRelayCallAnswerUseCase } from '../interfaces/chat-call.use-cases.interface';
import { CallSignalingPayloadMapper } from '../mappers/call-signaling-payload.mapper';

@Injectable()
export class RelayCallAnswerUseCase implements IRelayCallAnswerUseCase {
  constructor(
    @Inject(CALL_SIGNAL_PEER_RESOLVER) private readonly _peerResolver: ICallSignalPeerResolver,
    @Inject(CALL_SIGNALING_NOTIFIER) private readonly _signalingNotifier: ICallSignalingNotifier,
  ) {}

  async execute(senderId: string, dto: CallSdpSignalDto): Promise<void> {
    const peerId = await this._peerResolver.resolvePeerId(dto.callId, senderId);
    this._signalingNotifier.notifyCallAnswer(peerId, CallSignalingPayloadMapper.toSdpPayload(senderId, dto));
  }
}
