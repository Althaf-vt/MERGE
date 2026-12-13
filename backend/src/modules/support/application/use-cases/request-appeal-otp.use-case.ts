import { randomInt } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { EMAIL_SERVICE, IEmailService } from '../../../../shared/domain/interfaces/email-service.interface';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_APPEAL_OTP_LENGTH, SUPPORT_RATE_LIMIT_SCOPES } from '../../domain/constants/support.constants';
import {
  IRequestAppealOtpUseCase,
  RequestAppealOtpCommand,
  SUPPORT_APPEAL_OTP_CONFIG,
  SupportAppealOtpConfig,
} from '../interfaces/appeal-otp.use-cases.interface';
import { SUPPORT_APPEAL_OTP_STORE, ISupportAppealOtpStore } from '../interfaces/support-appeal-otp-store.interface';
import { SUPPORT_RATE_LIMITER, ISupportRateLimiter } from '../interfaces/support-rate-limiter.interface';

@Injectable()
export class RequestAppealOtpUseCase implements IRequestAppealOtpUseCase {
  constructor(
    @Inject(SUPPORT_RATE_LIMITER) private readonly _rateLimiter: ISupportRateLimiter,
    @Inject(SUPPORT_APPEAL_OTP_STORE) private readonly _otpStore: ISupportAppealOtpStore,
    @Inject(EMAIL_SERVICE) private readonly _email: IEmailService,
    @Inject(SUPPORT_APPEAL_OTP_CONFIG) private readonly _config: SupportAppealOtpConfig,
  ) {}

  public async execute(command: RequestAppealOtpCommand): Promise<void> {
    const email = command.email.trim().toLowerCase();
    const rateLimit = await this._rateLimiter.consume(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_OTP_REQUEST,
      email,
      this._config.rateLimitMaxRequests,
      this._config.rateLimitWindowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, SUPPORT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }

    const otp = randomInt(0, 10 ** SUPPORT_APPEAL_OTP_LENGTH)
      .toString()
      .padStart(SUPPORT_APPEAL_OTP_LENGTH, '0');
    await this._otpStore.store(email, otp, this._config.otpTtlSeconds);

    try {
      await this._email.sendSupportOtpEmail(email, otp, this._config.otpTtlSeconds);
    } catch (error: unknown) {
      await this._otpStore.delete(email);
      throw error;
    }
  }
}
