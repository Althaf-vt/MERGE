export const CALL_RING_TIMER_SERVICE = 'CALL_RING_TIMER_SERVICE';

export interface ICallRingTimerService {
  schedule(callId: string, timeoutMs: number, onTimeout: () => Promise<void>): void;
  cancel(callId: string): void;
}
