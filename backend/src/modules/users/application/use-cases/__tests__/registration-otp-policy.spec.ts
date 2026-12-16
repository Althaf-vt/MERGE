import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IEmailService } from '../../../../../shared/domain/interfaces/email-service.interface';
import { IPasswordHasher } from '../../../../../shared/domain/interfaces/password-hasher.interface';
import { ITokenservice } from '../../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../../shared/domain/interfaces/user-session.interface';
import type { IAuthSettingsFacade } from '../../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { USER_ERROR_MESSAGES } from '../../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../../domain/constants/user.constants';
import { IOtpService } from '../../../domain/interfaces/otp-service.interface';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { IUserAppConfig } from '../../interfaces/user-app-config.interface';
import { RegisterUserUseCase } from '../register-user.use-case';
import { ResendOtpUseCase } from '../resend-otp.use-case';

const VALID_EXPIRY_HOURS = 2;
const INVALID_EXPIRY_HOURS = 0;
const DEFAULT_SESSION_TTL_SECONDS = 3600;

describe('Registration OTP duration policy', () => {
  type AuthPolicy = Awaited<ReturnType<IAuthSettingsFacade['getAuthPolicy']>>;

  const createAuthPolicy = (overrides: Partial<AuthPolicy> = {}): AuthPolicy => ({
    allowRegistrations: true,
    requireEmailVerification: true,
    requireProfileCompletion: true,
    enableEmailLogin: true,
    enableGoogleLogin: true,
    sessionTimeoutDays: 7,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 30,
    verificationLinkExpiryHours: 24,
    ...overrides,
  });

  const createDependencies = (authPolicy: AuthPolicy) => {
    const userRepository = {
      findByEmail: jest.fn().mockResolvedValue(null),
    } as unknown as jest.Mocked<IUserRepository>;
    const otpService = {
      storeRegistrationDraft: jest.fn().mockResolvedValue(undefined),
      refreshRegistrationDraft: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<IOtpService>;
    const emailService = {
      sendOtpEmail: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<IEmailService>;
    const passwordHasher = {
      hash: jest.fn().mockResolvedValue('hashed-password'),
    } as unknown as jest.Mocked<IPasswordHasher>;
    const tokenService = {
      generateAccessToken: jest.fn().mockReturnValue('access-token'),
      generateRefreshToken: jest.fn().mockReturnValue('refresh-token'),
    } as unknown as jest.Mocked<ITokenservice>;
    const sessionService = {
      createSession: jest.fn().mockResolvedValue('session-id'),
    } as unknown as jest.Mocked<IUserSessionService>;
    const config: IUserAppConfig = {
      frontendUrl: 'http://localhost:3000',
      sessionTtlSeconds: DEFAULT_SESSION_TTL_SECONDS,
    };
    const authSettingsFacade = {
      getAuthPolicy: jest.fn().mockResolvedValue(authPolicy),
    } as unknown as jest.Mocked<IAuthSettingsFacade>;

    return {
      userRepository,
      otpService,
      emailService,
      passwordHasher,
      authSettingsFacade,
      registerUser: new RegisterUserUseCase(
        userRepository,
        otpService,
        emailService,
        passwordHasher,
        tokenService,
        sessionService,
        config,
        authSettingsFacade,
      ),
      resendOtp: new ResendOtpUseCase(
        userRepository,
        otpService,
        emailService,
        authSettingsFacade,
      ),
    };
  };

  it('applies verificationLinkExpiryHours in seconds to registration draft and OTP email', async () => {
    const deps = createDependencies(createAuthPolicy({ verificationLinkExpiryHours: VALID_EXPIRY_HOURS }));
    const expectedTtlSeconds = VALID_EXPIRY_HOURS * USER_POLICY.SECONDS_PER_HOUR;

    await deps.registerUser.execute(
      { email: 'newuser@example.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' },
      'device',
      '127.0.0.1',
    );

    expect(deps.otpService.storeRegistrationDraft).toHaveBeenCalledWith(
      'newuser@example.com',
      expect.any(String),
      'hashed-password',
      expectedTtlSeconds,
    );
    expect(deps.emailService.sendOtpEmail).toHaveBeenCalledWith(
      'newuser@example.com',
      expect.any(String),
      expectedTtlSeconds,
    );
  });

  it('falls back to USER_POLICY.REGISTRATION_OTP_TTL_SECONDS when verificationLinkExpiryHours is invalid', async () => {
    const deps = createDependencies(createAuthPolicy({ verificationLinkExpiryHours: INVALID_EXPIRY_HOURS }));

    await deps.registerUser.execute(
      { email: 'newuser@example.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' },
      'device',
      '127.0.0.1',
    );

    expect(deps.otpService.storeRegistrationDraft).toHaveBeenCalledWith(
      'newuser@example.com',
      expect.any(String),
      'hashed-password',
      USER_POLICY.REGISTRATION_OTP_TTL_SECONDS,
    );
    expect(deps.emailService.sendOtpEmail).toHaveBeenCalledWith(
      'newuser@example.com',
      expect.any(String),
      USER_POLICY.REGISTRATION_OTP_TTL_SECONDS,
    );
  });

  it('applies verificationLinkExpiryHours in seconds when resending registration OTP', async () => {
    const deps = createDependencies(createAuthPolicy({ verificationLinkExpiryHours: VALID_EXPIRY_HOURS }));
    const expectedTtlSeconds = VALID_EXPIRY_HOURS * USER_POLICY.SECONDS_PER_HOUR;

    await deps.resendOtp.execute({ email: 'NewUser@Example.com' });

    expect(deps.otpService.refreshRegistrationDraft).toHaveBeenCalledWith(
      'newuser@example.com',
      expect.any(String),
      expectedTtlSeconds,
    );
    expect(deps.emailService.sendOtpEmail).toHaveBeenCalledWith(
      'newuser@example.com',
      expect.any(String),
      expectedTtlSeconds,
    );
  });

  it('rejects resend when registrations or required email verification are disabled', async () => {
    const closedRegistration = createDependencies(createAuthPolicy({ allowRegistrations: false }));
    await expect(closedRegistration.resendOtp.execute({ email: 'newuser@example.com' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.REGISTRATION_CLOSED,
    } satisfies Partial<DomainException>);
    expect(closedRegistration.otpService.refreshRegistrationDraft).not.toHaveBeenCalled();

    const verificationDisabled = createDependencies(createAuthPolicy({ requireEmailVerification: false }));
    await expect(verificationDisabled.resendOtp.execute({ email: 'newuser@example.com' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.REGISTRATION_VERIFICATION_DISABLED,
    } satisfies Partial<DomainException>);
    expect(verificationDisabled.otpService.refreshRegistrationDraft).not.toHaveBeenCalled();
  });
});
