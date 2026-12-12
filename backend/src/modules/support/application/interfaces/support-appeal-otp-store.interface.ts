export const SUPPORT_APPEAL_OTP_STORE = 'SUPPORT_APPEAL_OTP_STORE';

export interface ISupportAppealOtpStore {
  store(email: string, otp: string, ttlSeconds: number): Promise<void>;
  verify(email: string, otp: string): Promise<boolean>;
  delete(email: string): Promise<void>;
}
