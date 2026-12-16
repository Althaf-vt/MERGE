import { Injectable, Inject } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import type { IUserRepository } from '../../domain/interfaces/user-repository.interface';
import { RegisterUserDto } from '../dtos/register-user.dto';
import { OTP_SERVICE } from '../../domain/interfaces/otp-service.interface';
import type { IOtpService } from '../../domain/interfaces/otp-service.interface';
import { EMAIL_SERVICE } from '../../../../shared/domain/interfaces/email-service.interface';
import type { IEmailService } from '../../../../shared/domain/interfaces/email-service.interface';
import { PASSWORD_HASHER } from '../../../../shared/domain/interfaces/password-hasher.interface';
import type { IPasswordHasher } from '../../../../shared/domain/interfaces/password-hasher.interface';
import { IRegisterUserUseCase } from '../interfaces/register-user.use-case.interface';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../domain/constants/user.constants';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { resolveRegistrationOtpTtlSeconds } from '../helpers/registration-otp-ttl.helper';

// Handles the user registration process, including validation,
// password hashing, OTP generation, and user creation.
@Injectable()
export class RegisterUserUseCase implements IRegisterUserUseCase {
  // Injects the user repository for data and Bcrypt service for password hashing.
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(OTP_SERVICE) private readonly _otpService: IOtpService,
    @Inject(EMAIL_SERVICE) private readonly _emailService: IEmailService,
    @Inject(PASSWORD_HASHER) private readonly _passwordHasher: IPasswordHasher,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  // Registers a new user and returns the creted UserEntity.
  async execute(dto: RegisterUserDto): Promise<void> {
    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    const existingUser = await this._userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new DomainException(ErrorCode.USER_ALREADY_EXISTS, USER_ERROR_MESSAGES.USER_ALREADY_EXISTS);
    }

    const passwordHash = await this._passwordHasher.hash(dto.password);

    const otp = Math.floor(USER_POLICY.OTP_MIN_VALUE + Math.random() * USER_POLICY.OTP_RANGE).toString();
    const otpTtlSeconds = resolveRegistrationOtpTtlSeconds(authPolicy.verificationLinkExpiryHours);

    await this._otpService.storeRegistrationDraft(
      dto.email,
      otp,
      passwordHash,
      otpTtlSeconds,
    );

    await this._emailService.sendOtpEmail(dto.email, otp, otpTtlSeconds);
  }
}
