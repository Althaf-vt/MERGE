export const CALL_ICE_SERVERS_CONFIG = 'CALL_ICE_SERVERS_CONFIG';
export const CALL_RING_CONFIG = 'CALL_RING_CONFIG';

export interface IceServersConfig {
  readonly stunUrls: readonly string[];
  readonly turnUrl?: string;
  readonly turnUsername?: string;
  readonly turnCredential?: string;
}

export interface CallRingConfig {
  readonly ringTimeoutSeconds: number;
}
