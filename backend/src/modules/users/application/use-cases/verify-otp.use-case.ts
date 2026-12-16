import { Injectable, Inject } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import type { IUserRepository } from '../../domain/interfaces/user-repository.interface';
import { VerifyOtpDto } from '../dtos/verify-otp.dto';
import { UserAggregate } from '../../domain/entities/user.entity';
import { OTP_SERVICE } from '../../domain/interfaces/otp-service.interface';
import type { IOtpService } from '../../domain/interfaces/otp-service.interface';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { AuthProvider, UserStatus } from '../../domain/enums/user.enums';
import { IVerifyOtpUseCase } from '../interfaces/verify-otp.use-case.interface';
import { UserResponseDto } from '../dtos/user-response.dto';
import { UserResponseMapper } from '../mappers/user-response.mapper';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../domain/constants/user.constants';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';

// Handles the OTP verification process and marks the user's email as verified
@Injectable()
export class VerifyOtpUseCase implements IVerifyOtpUseCase {
  // Injects the user repo for user lookup/update and the OTP service for OTP verification
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(OTP_SERVICE) private readonly _otpService: IOtpService,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async execute(dto: VerifyOtpDto): Promise<UserResponseDto> {
    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    if (!authPolicy.allowRegistrations) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.REGISTRATION_CLOSED);
    }

    // Verify OTP and retrieve temporary data from Redis
    const draftData = await this._otpService.verifyAndRetrieveDraft(dto.email, dto.otp);

    if (!draftData) {
      throw new DomainException(ErrorCode.OTP_INVALID, USER_ERROR_MESSAGES.OTP_INVALID);
    }

    const existingUser = await this._userRepository.findByEmail(dto.email);

    if (existingUser) {
      throw new DomainException(ErrorCode.USER_ALREADY_EXISTS, USER_ERROR_MESSAGES.USER_ALREADY_VERIFIED);
    }

    // Create the Domain Entity
    const newUser = new UserAggregate({
      email: new EmailVO(dto.email),
      passwordHash: draftData.passwordHash,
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

    // Save Permanently to DB
    const savedUser = await this._userRepository.create(newUser);

    await this._otpService.deleteDraft(dto.email);

    return UserResponseMapper.toResponse(savedUser);
  }
}
