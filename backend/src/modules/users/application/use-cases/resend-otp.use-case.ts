import { Inject, Injectable } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { IResendOtpUseCase } from '../interfaces/resend-otp.use-case.interface';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { IOtpService, OTP_SERVICE } from '../../domain/interfaces/otp-service.interface';
import { EMAIL_SERVICE, IEmailService } from '../../../../shared/domain/interfaces/email-service.interface';
import { ResendOtpDto } from '../dtos/resend-otp.dto';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../domain/constants/user.constants';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { resolveRegistrationOtpTtlSeconds } from '../helpers/registration-otp-ttl.helper';

@Injectable()
export class ResendOtpUseCase implements IResendOtpUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(OTP_SERVICE) private readonly _otpService: IOtpService,
    @Inject(EMAIL_SERVICE) private readonly _emailService: IEmailService,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async execute(dto: ResendOtpDto): Promise<void> {
    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    if (!authPolicy.allowRegistrations) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.REGISTRATION_CLOSED);
    }
    if (!authPolicy.requireEmailVerification) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.REGISTRATION_VERIFICATION_DISABLED);
    }

    const existingUser = await this._userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new DomainException(ErrorCode.USER_ALREADY_EXISTS, USER_ERROR_MESSAGES.USER_ALREADY_EXISTS);
    }

    const emailVo = new EmailVO(dto.email);
    const standardizedEmail = emailVo.getValue();

    const newOtp = Math.floor(USER_POLICY.OTP_MIN_VALUE + Math.random() * USER_POLICY.OTP_RANGE).toString();
    const otpTtlSeconds = resolveRegistrationOtpTtlSeconds(authPolicy.verificationLinkExpiryHours);

    await this._otpService.refreshRegistrationDraft(
      standardizedEmail,
      newOtp,
      otpTtlSeconds,
    );

    await this._emailService.sendOtpEmail(standardizedEmail, newOtp, otpTtlSeconds);
  }
}
