import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { ICallRingTimerService } from '../interfaces/call-ring-timer.service.interface';

@Injectable()
export class CallRingTimerService implements ICallRingTimerService, OnModuleDestroy {
  private readonly _logger = new Logger(CallRingTimerService.name);
  private readonly _timers = new Map<string, NodeJS.Timeout>();

  schedule(callId: string, timeoutMs: number, onTimeout: () => Promise<void>): void {
    this.cancel(callId);

    const timer = setTimeout(() => {
      this._timers.delete(callId);
      void onTimeout().catch((error: unknown) => {
        const { message } = normalizeError(error);
        this._logger.warn(CHAT_ERROR_MESSAGES.CALL_RING_TIMEOUT_FAILED(callId, message));
      });
    }, timeoutMs);

    if (typeof timer.unref === 'function') {
      timer.unref();
    }
    this._timers.set(callId, timer);
  }

  cancel(callId: string): void {
    const existing = this._timers.get(callId);
    if (!existing) return;
    clearTimeout(existing);
    this._timers.delete(callId);
  }

  onModuleDestroy(): void {
    for (const timer of this._timers.values()) {
      clearTimeout(timer);
    }
    this._timers.clear();
  }
}
