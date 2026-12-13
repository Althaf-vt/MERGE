import { SupportAppealOtpVerificationResponseDto } from '../dtos/support-ticket-response.dto';

export const REQUEST_APPEAL_OTP_USE_CASE = 'REQUEST_APPEAL_OTP_USE_CASE';
export const VERIFY_APPEAL_OTP_USE_CASE = 'VERIFY_APPEAL_OTP_USE_CASE';
export const SUPPORT_APPEAL_OTP_CONFIG = 'SUPPORT_APPEAL_OTP_CONFIG';

export interface RequestAppealOtpCommand {
  readonly email: string;
}

export interface VerifyAppealOtpCommand {
  readonly email: string;
  readonly otp: string;
  readonly ticketCode?: string;
}

export interface SupportAppealOtpConfig {
  readonly otpTtlSeconds: number;
  readonly rateLimitMaxRequests: number;
  readonly rateLimitWindowSeconds: number;
}

export interface IRequestAppealOtpUseCase {
  execute(command: RequestAppealOtpCommand): Promise<void>;
}

export interface IVerifyAppealOtpUseCase {
  execute(command: VerifyAppealOtpCommand): Promise<SupportAppealOtpVerificationResponseDto>;
}
