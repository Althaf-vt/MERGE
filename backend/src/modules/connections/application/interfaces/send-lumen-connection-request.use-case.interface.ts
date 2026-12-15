import { LumenConnectionRequestResultDto } from './connections-facade.interface';

export const SEND_LUMEN_CONNECTION_REQUEST_USE_CASE = Symbol('SEND_LUMEN_CONNECTION_REQUEST_USE_CASE');

export interface ISendLumenConnectionRequestUseCase {
  execute(senderId: string, recipientId: string, introMessage?: string): Promise<LumenConnectionRequestResultDto>;
}
