import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { CALL_POLICY } from '../../domain/constants/chat.constants';
import { CallEndReason, CallStatus, CallType } from '../../domain/enums/chat.enums';

export class InitiateCallDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsEnum(CallType)
  callType: CallType;
}

export class CallActionDto {
  @IsString()
  @IsNotEmpty()
  callId: string;
}

export class CallSdpSignalDto {
  @IsString()
  @IsNotEmpty()
  callId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.SDP_MAX_LENGTH)
  sdp: string;
}

export class CallIceCandidateDto {
  @IsString()
  @IsNotEmpty()
  callId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.ICE_CANDIDATE_MAX_LENGTH)
  candidate: string;

  @IsOptional()
  @IsString()
  sdpMid?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sdpMLineIndex?: number | null;
}

export interface IceServerDto {
  readonly urls: string | string[];
  readonly username?: string;
  readonly credential?: string;
}

export interface CallCallerSummaryDto {
  readonly userId: string;
  readonly displayName: string;
  readonly profilePhotoUrl: string | null;
}

export interface CallSessionResponseDto {
  readonly id: string;
  readonly callId: string;
  readonly conversationId: string;
  readonly callerId: string;
  readonly calleeId: string;
  readonly callType: CallType;
  readonly status: CallStatus;
  readonly startedAt: Date | null;
  readonly endedAt: Date | null;
  readonly durationSeconds: number;
  readonly endReason: CallEndReason | null;
  readonly createdAt: Date;
}
