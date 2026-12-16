import { AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { ITokenPayload, ITokenservice } from '../../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../../shared/domain/interfaces/user-session.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { ChatSocketAuthService } from '../chat-socket-auth.service';

describe('ChatSocketAuthService', () => {
  let verifyAccessTokenMock: jest.Mock<ITokenPayload | null, [string]>;
  let validateSessionMock: jest.Mock<Promise<boolean>, [string, string]>;
  let isProfileInteractableMock: jest.Mock<Promise<boolean>, [string]>;
  let service: ChatSocketAuthService;

  beforeEach(() => {
    verifyAccessTokenMock = jest.fn<ITokenPayload | null, [string]>();
    validateSessionMock = jest.fn<Promise<boolean>, [string, string]>().mockResolvedValue(true);
    isProfileInteractableMock = jest.fn<Promise<boolean>, [string]>().mockResolvedValue(true);

    const tokenService: jest.Mocked<ITokenservice> = {
      generateAccessToken: jest.fn(),
      generateRefreshToken: jest.fn(),
      verifyAccessToken: verifyAccessTokenMock,
      verifyRefreshToken: jest.fn(),
    };
    const sessionService: jest.Mocked<IUserSessionService> = {
      createSession: jest.fn(),
      renewSession: jest.fn(),
      getSessions: jest.fn(),
      validateSession: validateSessionMock,
      revokeSession: jest.fn(),
      revokeAllOtherSessions: jest.fn(),
      revokeAllSessions: jest.fn(),
    };
    const publicProfileFacade: jest.Mocked<IPublicProfileFacade> = {
      isProfileInteractable: isProfileInteractableMock,
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn(),
      blockUser: jest.fn(),
    };

    service = new ChatSocketAuthService(tokenService, sessionService, publicProfileFacade);
  });

  it('rejects missing credentials with UNAUTHORIZED', async () => {
    await expect(service.authenticateHandshake({})).rejects.toMatchObject({ code: ErrorCode.UNAUTHORIZED });
    await expect(service.authenticateHandshake({ authToken: 'Bearer   ' })).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
    });
  });

  it('rejects invalid JWT tokens with UNAUTHORIZED', async () => {
    verifyAccessTokenMock.mockReturnValue(null);
    await expect(service.authenticateHandshake({ authToken: 'bad-token' })).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
    });
  });

  it('rejects AdminRole tokens with FORBIDDEN', async () => {
    verifyAccessTokenMock.mockReturnValue({
      userId: 'admin-1',
      email: 'admin@merge.app',
      role: AdminRole.ADMIN,
      sessionId: 'sess-1',
    });

    await expect(service.authenticateHandshake({ authToken: 'admin-jwt' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
  });

  it('rejects missing or expired Redis sessions with UNAUTHORIZED', async () => {
    verifyAccessTokenMock.mockReturnValue({
      userId: 'user-1',
      email: 'u@merge.app',
      role: 'USER',
      sessionId: 'sess-1',
    });
    validateSessionMock.mockResolvedValue(false);

    await expect(service.authenticateHandshake({ authorizationHeader: 'Bearer valid-jwt' })).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
    });
    expect(verifyAccessTokenMock).toHaveBeenCalledWith('valid-jwt');
  });

  it('rejects non-interactable accounts with FORBIDDEN', async () => {
    verifyAccessTokenMock.mockReturnValue({
      userId: 'user-1',
      email: 'u@merge.app',
      role: 'USER',
      sessionId: 'sess-1',
    });
    isProfileInteractableMock.mockResolvedValue(false);

    await expect(service.authenticateHandshake({ authToken: 'Bearer valid-jwt' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
  });

  it('authenticates valid user token with active Redis session and interactable profile', async () => {
    verifyAccessTokenMock.mockReturnValue({
      userId: 'user-1',
      email: 'u@merge.app',
      role: 'USER',
      sessionId: 'sess-1',
    });

    const user = await service.authenticateHandshake({ authToken: 'valid-jwt' });
    expect(user).toEqual({ userId: 'user-1', sessionId: 'sess-1', email: 'u@merge.app' });
  });
});
