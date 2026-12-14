export const CALL_SIGNAL_PEER_RESOLVER = 'CALL_SIGNAL_PEER_RESOLVER';

export interface ICallSignalPeerResolver {
  resolvePeerId(callId: string, senderId: string): Promise<string>;
}
