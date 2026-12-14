import { CallIceCandidateDto, CallSessionResponseDto, IceServerDto, InitiateCallDto } from '../dtos/chat-call.dto';

export const CALL_WEBRTC_CONFIG = 'CALL_WEBRTC_CONFIG';
export const GET_ICE_SERVERS_USE_CASE = 'GET_ICE_SERVERS_USE_CASE';
export const INITIATE_CALL_USE_CASE = 'INITIATE_CALL_USE_CASE';
export const ACCEPT_CALL_USE_CASE = 'ACCEPT_CALL_USE_CASE';
export const DECLINE_CALL_USE_CASE = 'DECLINE_CALL_USE_CASE';
export const END_CALL_USE_CASE = 'END_CALL_USE_CASE';
export const RELAY_CALL_OFFER_USE_CASE = 'RELAY_CALL_OFFER_USE_CASE';
export const RELAY_CALL_ANSWER_USE_CASE = 'RELAY_CALL_ANSWER_USE_CASE';
export const RELAY_CALL_ICE_CANDIDATE_USE_CASE = 'RELAY_CALL_ICE_CANDIDATE_USE_CASE';
export const EXPIRE_RINGING_CALL_USE_CASE = 'EXPIRE_RINGING_CALL_USE_CASE';

export interface CallWebRtcConfig {
  readonly stunUrls: readonly string[];
  readonly turnUrl?: string;
  readonly turnUsername?: string;
  readonly turnCredential?: string;
  readonly ringTimeoutSeconds: number;
}

export interface IGetIceServersUseCase {
  execute(): IceServerDto[];
}

export interface IInitiateCallUseCase {
  execute(callerId: string, dto: InitiateCallDto): Promise<CallSessionResponseDto>;
}

export interface IAcceptCallUseCase {
  execute(calleeId: string, callId: string): Promise<CallSessionResponseDto>;
}

export interface IDeclineCallUseCase {
  execute(calleeId: string, callId: string): Promise<CallSessionResponseDto>;
}

export interface IEndCallUseCase {
  execute(actorUserId: string, callId: string): Promise<CallSessionResponseDto>;
}

export interface IRelayCallOfferUseCase {
  execute(senderId: string, callId: string, sdp: string): Promise<void>;
}

export interface IRelayCallAnswerUseCase {
  execute(senderId: string, callId: string, sdp: string): Promise<void>;
}

export interface IRelayCallIceCandidateUseCase {
  execute(senderId: string, dto: CallIceCandidateDto): Promise<void>;
}

export interface IExpireRingingCallUseCase {
  execute(callId: string): Promise<void>;
}
