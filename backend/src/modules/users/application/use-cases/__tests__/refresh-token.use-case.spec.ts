import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { ITokenservice } from '../../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../../shared/domain/interfaces/user-session.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import type { IAuthSettingsFacade } from '../../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { USER_ERROR_MESSAGES } from '../../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../../domain/constants/user.constants';
import { UserAggregate } from '../../../domain/entities/user.entity';
import { AuthProvider, UserRole, UserStatus } from '../../../domain/enums/user.enums';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { IUserAppConfig } from '../../interfaces/user-app-config.interface';
import { RefreshTokenUseCase } from '../refresh-token.use-case';

const DEFAULT_SESSION_TTL_SECONDS = 3600;

describe('RefreshTokenUseCase', () => {
  type AuthPolicy = Awaited<ReturnType<IAuthSettingsFacade['getAuthPolicy']>>;

  const createAuthPolicy = (sessionTimeoutDays = 7): AuthPolicy => ({
    allowRegistrations: true,
    requireEmailVerification: true,
    requireProfileCompletion: true,
    enableEmailLogin: true,
    enableGoogleLogin: true,
    sessionTimeoutDays,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 30,
    verificationLinkExpiryHours: 24,
  });

  const createUser = (accountStatus = UserStatus.ACTIVE): UserAggregate =>
    new UserAggregate({
      id: 'user-id',
      email: new EmailVO('person@example.com'),
      passwordHash: 'password-hash',
      authProvider: AuthProvider.EMAIL,
      isEmailVerified: true,
      accountStatus,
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

  const createDependencies = (sessionTimeoutDays = 7) => {
    const userRepository = {
      findById: jest.fn().mockResolvedValue(createUser()),
    } as unknown as jest.Mocked<IUserRepository>;
    const tokenService = {
      verifyRefreshToken: jest.fn().mockReturnValue({
        userId: 'user-id',
        email: 'person@example.com',
        role: UserRole.USER,
        sessionId: 'session-id',
      }),
      generateAccessToken: jest.fn().mockReturnValue('new-access-token'),
      generateRefreshToken: jest.fn().mockReturnValue('new-refresh-token'),
    } as unknown as jest.Mocked<ITokenservice>;
    const sessionService = {
      renewSession: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<IUserSessionService>;
    const config: IUserAppConfig = {
      frontendUrl: 'http://localhost:3000',
      sessionTtlSeconds: DEFAULT_SESSION_TTL_SECONDS,
    };
    const authSettingsFacade = {
      getAuthPolicy: jest.fn().mockResolvedValue(createAuthPolicy(sessionTimeoutDays)),
    } as unknown as jest.Mocked<IAuthSettingsFacade>;

    return {
      userRepository,
      tokenService,
      sessionService,
      config,
      authSettingsFacade,
      useCase: new RefreshTokenUseCase(
        userRepository,
        tokenService,
        sessionService,
        config,
        authSettingsFacade,
      ),
    };
  };

  it('renews the existing session and signs the refresh token with sessionTimeoutDays', async () => {
    const deps = createDependencies(10);
    const expectedTtlSeconds = 10 * USER_POLICY.SECONDS_PER_DAY;

    const result = await deps.useCase.execute({ refreshToken: 'valid-refresh-token' });

    expect(deps.sessionService.renewSession).toHaveBeenCalledWith('user-id', 'session-id', expectedTtlSeconds);
    expect(deps.tokenService.generateRefreshToken).toHaveBeenCalledWith(
      {
        userId: 'user-id',
        email: 'person@example.com',
        role: UserRole.USER,
        sessionId: 'session-id',
      },
      expectedTtlSeconds,
    );
    expect(result).toMatchObject({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      sessionTtlSeconds: expectedTtlSeconds,
    });
  });

  it('rejects when session renewal loses a revocation race or the session is expired', async () => {
    const deps = createDependencies(7);
    deps.sessionService.renewSession.mockResolvedValue(false);

    await expect(deps.useCase.execute({ refreshToken: 'valid-refresh-token' })).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      message: USER_ERROR_MESSAGES.SESSION_EXPIRED_OR_REVOKED,
    } satisfies Partial<DomainException>);
    expect(deps.tokenService.generateAccessToken).not.toHaveBeenCalled();
    expect(deps.tokenService.generateRefreshToken).not.toHaveBeenCalled();
  });

  it('rejects inactive or missing accounts without renewing the session', async () => {
    const deps = createDependencies(7);
    deps.userRepository.findById.mockResolvedValue(createUser(UserStatus.SUSPENDED));

    await expect(deps.useCase.execute({ refreshToken: 'valid-refresh-token' })).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
      message: USER_ERROR_MESSAGES.ACCOUNT_INACTIVE_OR_DELETED,
    } satisfies Partial<DomainException>);
    expect(deps.sessionService.renewSession).not.toHaveBeenCalled();
  });

  it('rejects invalid refresh tokens and tokens missing a sessionId', async () => {
    const invalidDeps = createDependencies();
    invalidDeps.tokenService.verifyRefreshToken.mockReturnValue(null);

    await expect(invalidDeps.useCase.execute({ refreshToken: 'bad-token' })).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
      message: USER_ERROR_MESSAGES.INVALID_REFRESH_TOKEN,
    } satisfies Partial<DomainException>);

    const missingSessionDeps = createDependencies();
    missingSessionDeps.tokenService.verifyRefreshToken.mockReturnValue({
      userId: 'user-id',
      email: 'person@example.com',
      role: UserRole.USER,
    });

    await expect(missingSessionDeps.useCase.execute({ refreshToken: 'no-session-token' })).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      message: USER_ERROR_MESSAGES.SESSION_ID_MISSING,
    } satisfies Partial<DomainException>);
  });
});
