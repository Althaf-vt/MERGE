import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { CALL_POLICY } from '../../domain/constants/chat.constants';
import { CallEndReason, CallStatus, CallType } from '../../domain/enums/chat.enums';

function trimStringValue({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class InitiateCallDto {
  @Transform(trimStringValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.ID_MAX_LENGTH)
  conversationId: string;

  @IsEnum(CallType)
  callType: CallType;
}

export class CallActionDto {
  @Transform(trimStringValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.ID_MAX_LENGTH)
  callId: string;
}

export class CallSdpSignalDto {
  @Transform(trimStringValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.ID_MAX_LENGTH)
  callId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.SDP_MAX_LENGTH)
  sdp: string;
}

export class CallIceCandidateDto {
  @Transform(trimStringValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.ID_MAX_LENGTH)
  callId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(CALL_POLICY.ICE_CANDIDATE_MAX_LENGTH)
  candidate: string;

  @IsOptional()
  @Transform(trimStringValue)
  @IsString()
  @MaxLength(CALL_POLICY.SDP_MID_MAX_LENGTH)
  sdpMid?: string | null;

  @IsOptional()
  @IsInt()
  @Min(CALL_POLICY.MIN_ICE_LINE_INDEX)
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
