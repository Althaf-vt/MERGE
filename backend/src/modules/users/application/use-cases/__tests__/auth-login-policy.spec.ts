import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IPasswordHasher } from '../../../../../shared/domain/interfaces/password-hasher.interface';
import { ITokenservice } from '../../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../../shared/domain/interfaces/user-session.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import type { IAuthSettingsFacade } from '../../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { AuthProvider, UserStatus } from '../../../domain/enums/user.enums';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { IGoogleAuthService } from '../../../domain/interfaces/google-auth-service.interface';
import { UserAggregate } from '../../../domain/entities/user.entity';
import { USER_ERROR_MESSAGES } from '../../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../../domain/constants/user.constants';
import { LoginUserUseCase } from '../login-user.use-case';
import { GoogleLoginUseCase } from '../google-login.use-case';
import { IUserAppConfig } from '../../interfaces/user-app-config.interface';
import { GoogleLoginDto } from '../../dtos/google-login.dto';
import { LoginUserDto } from '../../dtos/login-user.dto';

describe('Authentication login policy', () => {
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

  const createUser = (isEmailVerified: boolean, authProvider = AuthProvider.EMAIL): UserAggregate =>
    new UserAggregate({
      id: 'user-id',
      email: new EmailVO('person@example.com'),
      passwordHash: 'password-hash',
      authProvider,
      isEmailVerified,
      accountStatus: UserStatus.ACTIVE,
      kycCompleted: false,
      onboardingStep: 1,
      onboardingCompleted: false,
      profileCompleted: false,
      castingDirectorCompleted: false,
      lumenEnabled: true,
      dailyMatchHours: [],
      lumenRecommendationGeneratedToday: 0,
      lastLumenReset: new Date(),
    });

  const createDependencies = (authPolicy: AuthPolicy) => {
    const repository = {
      findByEmail: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;
    const passwordHasher = {
      compare: jest.fn().mockResolvedValue(true),
    } as jest.Mocked<IPasswordHasher>;
    const tokenService = {
      generateAccessToken: jest.fn().mockReturnValue('access-token'),
      generateRefreshToken: jest.fn().mockReturnValue('refresh-token'),
    } as unknown as jest.Mocked<ITokenservice>;
    const sessionService = {
      createSession: jest.fn().mockResolvedValue('session-id'),
    } as unknown as jest.Mocked<IUserSessionService>;
    const googleAuthService = {
      verifyToken: jest.fn().mockResolvedValue({ email: 'person@example.com' }),
    } as unknown as jest.Mocked<IGoogleAuthService>;
    const systemSettingsFacade = {
      getAuthPolicy: jest.fn().mockResolvedValue(authPolicy),
    } as unknown as jest.Mocked<IAuthSettingsFacade>;
    const config: IUserAppConfig = {
      frontendUrl: 'http://localhost:3000',
      sessionTtlSeconds: 3600,
    };

    return {
      repository,
      passwordHasher,
      tokenService,
      sessionService,
      googleAuthService,
      systemSettingsFacade,
      login: new LoginUserUseCase(
        repository,
        passwordHasher,
        tokenService,
        sessionService,
        config,
        systemSettingsFacade,
      ),
      googleLogin: new GoogleLoginUseCase(
        repository,
        tokenService,
        sessionService,
        googleAuthService,
        config,
        systemSettingsFacade,
      ),
    };
  };

  const loginDto: LoginUserDto = { email: 'person@example.com', password: 'password' };
  const googleLoginDto: GoogleLoginDto = { idToken: 'google-id-token' };

  it('rejects password sign-in when email login is disabled', async () => {
    const dependencies = createDependencies(createAuthPolicy({ enableEmailLogin: false }));

    await expect(dependencies.login.execute(loginDto, 'device', '127.0.0.1')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.EMAIL_LOGIN_DISABLED,
    } satisfies Partial<DomainException>);
    expect(dependencies.repository.findByEmail).not.toHaveBeenCalled();
  });

  it('requires verified email for password sign-in only when configured', async () => {
    const verifiedEmailRequired = createDependencies(createAuthPolicy({ requireEmailVerification: true }));
    verifiedEmailRequired.repository.findByEmail.mockResolvedValue(createUser(false));

    await expect(verifiedEmailRequired.login.execute(loginDto, 'device', '127.0.0.1')).rejects.toMatchObject({
      code: ErrorCode.EMAIL_NOT_VERIFIED,
    });

    const verifiedEmailOptional = createDependencies(createAuthPolicy({ requireEmailVerification: false }));
    verifiedEmailOptional.repository.findByEmail.mockResolvedValue(createUser(false));

    await expect(verifiedEmailOptional.login.execute(loginDto, 'device', '127.0.0.1')).resolves.toMatchObject({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
  });

  it('rejects Google sign-in when Google login is disabled', async () => {
    const dependencies = createDependencies(createAuthPolicy({ enableGoogleLogin: false }));

    await expect(
      dependencies.googleLogin.execute(googleLoginDto, 'device', '127.0.0.1'),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.GOOGLE_LOGIN_DISABLED,
    } satisfies Partial<DomainException>);
    expect(dependencies.googleAuthService.verifyToken).not.toHaveBeenCalled();
  });

  it('rejects Google account creation after resolving identity when registration is closed', async () => {
    const dependencies = createDependencies(createAuthPolicy({ allowRegistrations: false }));
    dependencies.repository.findByEmail.mockResolvedValue(null);

    await expect(
      dependencies.googleLogin.execute(googleLoginDto, 'device', '127.0.0.1'),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: USER_ERROR_MESSAGES.REGISTRATION_CLOSED,
    } satisfies Partial<DomainException>);
    expect(dependencies.googleAuthService.verifyToken).toHaveBeenCalledWith(googleLoginDto.idToken);
    expect(dependencies.repository.create).not.toHaveBeenCalled();
  });

  it('allows existing Google users to sign in when registration is closed', async () => {
    const dependencies = createDependencies(createAuthPolicy({ allowRegistrations: false }));
    dependencies.repository.findByEmail.mockResolvedValue(createUser(true, AuthProvider.GOOGLE));

    await expect(
      dependencies.googleLogin.execute(googleLoginDto, 'device', '127.0.0.1'),
    ).resolves.toMatchObject({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(dependencies.repository.create).not.toHaveBeenCalled();
  });

  it('applies sessionTimeoutDays to Redis session creation, refresh token signing, and TTL metadata for email login', async () => {
    const dependencies = createDependencies(createAuthPolicy({ sessionTimeoutDays: 14 }));
    dependencies.repository.findByEmail.mockResolvedValue(createUser(true));
    const expectedTtlSeconds = 14 * USER_POLICY.SECONDS_PER_DAY;

    const result = await dependencies.login.execute(loginDto, 'device', '127.0.0.1');

    expect(dependencies.sessionService.createSession).toHaveBeenCalledWith(
      'user-id',
      'device',
      '127.0.0.1',
      expectedTtlSeconds,
    );
    expect(dependencies.tokenService.generateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-id', sessionId: 'session-id' }),
      expectedTtlSeconds,
    );
    expect(result.sessionTtlSeconds).toBe(expectedTtlSeconds);
  });

  it('applies sessionTimeoutDays to Redis session creation, refresh token signing, and TTL metadata for Google login', async () => {
    const dependencies = createDependencies(createAuthPolicy({ sessionTimeoutDays: 3 }));
    dependencies.repository.findByEmail.mockResolvedValue(createUser(true, AuthProvider.GOOGLE));
    const expectedTtlSeconds = 3 * USER_POLICY.SECONDS_PER_DAY;

    const result = await dependencies.googleLogin.execute(googleLoginDto, 'device', '127.0.0.1');

    expect(dependencies.sessionService.createSession).toHaveBeenCalledWith(
      'user-id',
      'device',
      '127.0.0.1',
      expectedTtlSeconds,
    );
    expect(dependencies.tokenService.generateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-id', sessionId: 'session-id' }),
      expectedTtlSeconds,
    );
    expect(result.sessionTtlSeconds).toBe(expectedTtlSeconds);
  });
});
