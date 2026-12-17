import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IEmailService } from '../../../../../shared/domain/interfaces/email-service.interface';
import { IPasswordHasher } from '../../../../../shared/domain/interfaces/password-hasher.interface';
import { ITokenservice } from '../../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../../shared/domain/interfaces/user-session.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import type { IAuthSettingsFacade } from '../../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { USER_ERROR_MESSAGES } from '../../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../../domain/constants/user.constants';
import { UserAggregate } from '../../../domain/entities/user.entity';
import { AuthProvider, UserStatus } from '../../../domain/enums/user.enums';
import { IOtpService } from '../../../domain/interfaces/otp-service.interface';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { IUserAppConfig } from '../../interfaces/user-app-config.interface';
import { RegisterUserUseCase } from '../register-user.use-case';
import { VerifyOtpUseCase } from '../verify-otp.use-case';

const DIRECT_SIGNUP_SESSION_DAYS = 14;
const DEFAULT_SESSION_TTL_SECONDS = 3600;
const TEST_OTP = '123456';

describe('Registration with or without OTP', () => {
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

  const createPersistedUser = (email = 'newuser@example.com'): UserAggregate =>
    new UserAggregate({
      id: 'created-user-id',
      email: new EmailVO(email),
      passwordHash: 'hashed-password',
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

  const createDependencies = (authPolicy: AuthPolicy) => {
    const userRepository = {
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(
        async (entity: UserAggregate) =>
          new UserAggregate({
            id: 'created-user-id',
            email: entity.email,
            passwordHash: entity.passwordHash,
            authProvider: entity.authProvider,
            isEmailVerified: entity.isEmailVerified,
            accountStatus: entity.accountStatus,
            kycCompleted: entity.kycCompleted,
            onboardingStep: entity.onboardingStep,
            onboardingCompleted: entity.onboardingCompleted,
            profileCompleted: entity.profileCompleted,
            castingDirectorCompleted: entity.castingDirectorCompleted,
            lumenEnabled: entity.lumenEnabled,
            dailyMatchHours: entity.dailyMatchHours,
            lumenRecommendationGeneratedToday: entity.lumenRecommendationsGeneratedToday,
            lastLumenReset: entity.lastLumenReset ?? new Date(),
          }),
      ),
    } as unknown as jest.Mocked<IUserRepository>;
    const otpService = {
      storeRegistrationDraft: jest.fn().mockResolvedValue(undefined),
      verifyAndRetrieveDraft: jest.fn().mockResolvedValue({ passwordHash: 'hashed-password' }),
      deleteDraft: jest.fn().mockResolvedValue(undefined),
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
      tokenService,
      sessionService,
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
      verifyOtp: new VerifyOtpUseCase(userRepository, otpService, authSettingsFacade),
    };
  };

  it('closes both registration and OTP verification when allowRegistrations is disabled', async () => {
    const deps = createDependencies(createAuthPolicy({ allowRegistrations: false }));

    await expect(
      deps.registerUser.execute(
        { email: 'newuser@example.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' },
        'device',
        '127.0.0.1',
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.REGISTRATION_CLOSED,
    } satisfies Partial<DomainException>);
    expect(deps.userRepository.create).not.toHaveBeenCalled();

    await expect(deps.verifyOtp.execute({ email: 'newuser@example.com', otp: TEST_OTP })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.REGISTRATION_CLOSED,
    } satisfies Partial<DomainException>);
    expect(deps.otpService.verifyAndRetrieveDraft).not.toHaveBeenCalled();
  });

  it('preserves the OTP draft sequence when requireEmailVerification is enabled', async () => {
    const deps = createDependencies(createAuthPolicy({ requireEmailVerification: true }));

    const result = await deps.registerUser.execute(
      { email: 'NewUser@Example.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' },
      'device',
      '127.0.0.1',
    );

    expect(result).toEqual({ requiresVerification: true });
    expect(deps.otpService.storeRegistrationDraft).toHaveBeenCalled();
    expect(deps.userRepository.create).not.toHaveBeenCalled();
    expect(deps.sessionService.createSession).not.toHaveBeenCalled();
  });

  it('creates an email-verified account and issues a session when verification is disabled even if email login is off', async () => {
    const deps = createDependencies(
      createAuthPolicy({
        requireEmailVerification: false,
        enableEmailLogin: false,
        sessionTimeoutDays: DIRECT_SIGNUP_SESSION_DAYS,
      }),
    );
    const expectedTtlSeconds = DIRECT_SIGNUP_SESSION_DAYS * USER_POLICY.SECONDS_PER_DAY;

    const result = await deps.registerUser.execute(
      { email: 'NewUser@Example.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' },
      'device',
      '127.0.0.1',
    );

    expect(deps.userRepository.create).toHaveBeenCalledTimes(1);
    const createdEntity = deps.userRepository.create.mock.calls[0][0];
    expect(createdEntity.isEmailVerified).toBe(true);
    expect(createdEntity.onboardingStep).toBe(USER_POLICY.ONBOARDING_STEPS.INITIAL);
    expect(deps.sessionService.createSession).toHaveBeenCalledWith(
      'created-user-id',
      'device',
      '127.0.0.1',
      expectedTtlSeconds,
    );
    expect(deps.tokenService.generateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'created-user-id', sessionId: 'session-id' }),
      expectedTtlSeconds,
    );
    expect(result).toMatchObject({
      requiresVerification: false,
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      sessionTtlSeconds: expectedTtlSeconds,
      user: expect.objectContaining({ id: 'created-user-id', email: 'newuser@example.com', isEmailVerified: true }),
    });
  });

  it('rejects duplicate registration submissions without creating a second user or issuing a session', async () => {
    const deps = createDependencies(createAuthPolicy({ requireEmailVerification: false }));
    deps.userRepository.findByEmail.mockResolvedValue(createPersistedUser());

    await expect(
      deps.registerUser.execute(
        { email: 'newuser@example.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' },
        'device',
        '127.0.0.1',
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.USER_ALREADY_EXISTS,
      message: USER_ERROR_MESSAGES.USER_ALREADY_EXISTS,
    } satisfies Partial<DomainException>);
    expect(deps.userRepository.create).not.toHaveBeenCalled();
    expect(deps.sessionService.createSession).not.toHaveBeenCalled();
  });

  it('completes a pending OTP even after requireEmailVerification is turned off while registrations remain open', async () => {
    const deps = createDependencies(createAuthPolicy({ requireEmailVerification: false, allowRegistrations: true }));

    const user = await deps.verifyOtp.execute({ email: 'newuser@example.com', otp: TEST_OTP });

    expect(deps.userRepository.create).toHaveBeenCalledTimes(1);
    expect(deps.otpService.deleteDraft).toHaveBeenCalledWith('newuser@example.com');
    expect(user).toMatchObject({ id: 'created-user-id', email: 'newuser@example.com', isEmailVerified: true });
  });
});
