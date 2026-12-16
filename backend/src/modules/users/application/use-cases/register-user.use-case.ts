import { Injectable, Inject } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import type { IUserRepository } from '../../domain/interfaces/user-repository.interface';
import { RegisterUserDto } from '../dtos/register-user.dto';
import { OTP_SERVICE } from '../../domain/interfaces/otp-service.interface';
import type { IOtpService } from '../../domain/interfaces/otp-service.interface';
import { EMAIL_SERVICE } from '../../../../shared/domain/interfaces/email-service.interface';
import type { IEmailService } from '../../../../shared/domain/interfaces/email-service.interface';
import { PASSWORD_HASHER } from '../../../../shared/domain/interfaces/password-hasher.interface';
import type { IPasswordHasher } from '../../../../shared/domain/interfaces/password-hasher.interface';
import { TOKEN_SERVICE } from '../../../../shared/domain/interfaces/token-service.interface';
import type { ITokenservice } from '../../../../shared/domain/interfaces/token-service.interface';
import { USER_SESSION_SERVICE } from '../../../../shared/domain/interfaces/user-session.interface';
import type { IUserSessionService } from '../../../../shared/domain/interfaces/user-session.interface';
import { IRegisterUserUseCase, RegisterUserResult } from '../interfaces/register-user.use-case.interface';
import { USER_APP_CONFIG } from '../interfaces/user-app-config.interface';
import type { IUserAppConfig } from '../interfaces/user-app-config.interface';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../domain/constants/user.constants';
import { UserAggregate } from '../../domain/entities/user.entity';
import { AuthProvider, UserStatus } from '../../domain/enums/user.enums';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { issueUserAuthSession } from '../helpers/auth-session.helper';
import { resolveRegistrationOtpTtlSeconds } from '../helpers/registration-otp-ttl.helper';
import { UserResponseMapper } from '../mappers/user-response.mapper';

// Handles the user registration process, including validation,
// password hashing, OTP generation, and user creation.
@Injectable()
export class RegisterUserUseCase implements IRegisterUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(OTP_SERVICE) private readonly _otpService: IOtpService,
    @Inject(EMAIL_SERVICE) private readonly _emailService: IEmailService,
    @Inject(PASSWORD_HASHER) private readonly _passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(USER_SESSION_SERVICE) private readonly _sessionService: IUserSessionService,
    @Inject(USER_APP_CONFIG) private readonly _config: IUserAppConfig,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async execute(dto: RegisterUserDto, deviceInfo: string, ipAddress: string): Promise<RegisterUserResult> {
    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    if (!authPolicy.allowRegistrations) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.REGISTRATION_CLOSED);
    }

    const emailVo = new EmailVO(dto.email);
    const normalizedEmail = emailVo.getValue();

    const existingUser = await this._userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new DomainException(ErrorCode.USER_ALREADY_EXISTS, USER_ERROR_MESSAGES.USER_ALREADY_EXISTS);
    }

    const passwordHash = await this._passwordHasher.hash(dto.password);

    if (authPolicy.requireEmailVerification) {
      const otp = Math.floor(USER_POLICY.OTP_MIN_VALUE + Math.random() * USER_POLICY.OTP_RANGE).toString();
      const otpTtlSeconds = resolveRegistrationOtpTtlSeconds(authPolicy.verificationLinkExpiryHours);

      await this._otpService.storeRegistrationDraft(normalizedEmail, otp, passwordHash, otpTtlSeconds);
      await this._emailService.sendOtpEmail(normalizedEmail, otp, otpTtlSeconds);

      return { requiresVerification: true };
    }

    const newUser = new UserAggregate({
      email: emailVo,
      passwordHash,
      authProvider: AuthProvider.EMAIL,
      isEmailVerified: true,
      accountStatus: UserStatus.ACTIVE,
      kycCompleted: false,
      onboardingStep: USER_POLICY.ONBOARDING_STEPS.INITIAL,
      onboardingCompleted: false,
      profileCompleted: false,
      castingDirectorCompleted: false,
      lumenEnabled: true,
      dailyMatchHours: [],
      lumenRecommendationGeneratedToday: 0,
      lastLumenReset: new Date(),
    });

    const savedUser = await this._userRepository.create(newUser);
    const session = await issueUserAuthSession({
      user: savedUser,
      deviceInfo,
      ipAddress,
      sessionTimeoutDays: authPolicy.sessionTimeoutDays,
      fallbackTtlSeconds: this._config.sessionTtlSeconds,
      sessionService: this._sessionService,
      tokenService: this._tokenService,
    });

    return UserResponseMapper.toRegisterAuthenticatedResult(
      session.user,
      session.accessToken,
      session.refreshToken,
      session.sessionTtlSeconds,
    );
  }
}
