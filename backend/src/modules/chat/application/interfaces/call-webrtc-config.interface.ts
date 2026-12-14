export const CALL_ICE_SERVERS_CONFIG = 'CALL_ICE_SERVERS_CONFIG';
export const CALL_WEBRTC_CONFIG = 'CALL_WEBRTC_CONFIG';

export interface IceServersConfig {
  readonly stunUrls: readonly string[];
  readonly turnUrl?: string;
  readonly turnUsername?: string;
  readonly turnCredential?: string;
}

export interface CallWebRtcConfig extends IceServersConfig {
  readonly ringTimeoutSeconds: number;
}
