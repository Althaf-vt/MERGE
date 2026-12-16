import { JwtService } from '@nestjs/jwt';
import { ITokenPayload } from '../../../../domain/interfaces/token-service.interface';
import { JwtTokenService } from '../jwt-token.service';

const TEST_ACCESS_SECRET = 'test-access-secret';
const TEST_REFRESH_SECRET = 'test-refresh-secret';
const DEFAULT_ACCESS_EXPIRATION = '15m';
const DEFAULT_REFRESH_EXPIRATION = '7d';
const REFRESH_EXPIRATION_OVERRIDE_SECONDS = 1800;

describe('JwtTokenService refresh expiration', () => {
  const environmentValues: Record<string, string | undefined> = {};
  let tokenService: JwtTokenService;
  let signSpy: jest.SpyInstance;

  beforeEach(() => {
    environmentValues.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
    environmentValues.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
    environmentValues.JWT_ACCESS_EXPIRATION = process.env.JWT_ACCESS_EXPIRATION;
    environmentValues.JWT_REFRESH_EXPIRATION = process.env.JWT_REFRESH_EXPIRATION;

    process.env.JWT_ACCESS_SECRET = TEST_ACCESS_SECRET;
    process.env.JWT_REFRESH_SECRET = TEST_REFRESH_SECRET;
    process.env.JWT_ACCESS_EXPIRATION = DEFAULT_ACCESS_EXPIRATION;
    process.env.JWT_REFRESH_EXPIRATION = DEFAULT_REFRESH_EXPIRATION;

    const jwtService = new JwtService();
    signSpy = jest.spyOn(jwtService, 'sign').mockReturnValue('signed-token');
    tokenService = new JwtTokenService(jwtService);
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(environmentValues)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    jest.restoreAllMocks();
  });

  const payload: ITokenPayload = {
    userId: 'user-id',
    email: 'user@example.com',
    role: 'USER',
  };

  it('preserves the default access-token expiration', () => {
    tokenService.generateAccessToken(payload);

    expect(signSpy).toHaveBeenCalledWith(payload, {
      secret: TEST_ACCESS_SECRET,
      expiresIn: DEFAULT_ACCESS_EXPIRATION,
    });
  });

  it('preserves the default refresh-token expiration when no override is provided', () => {
    tokenService.generateRefreshToken(payload);

    expect(signSpy).toHaveBeenCalledWith(payload, {
      secret: TEST_REFRESH_SECRET,
      expiresIn: DEFAULT_REFRESH_EXPIRATION,
    });
  });

  it('uses the optional refresh expiration override in seconds', () => {
    tokenService.generateRefreshToken(payload, REFRESH_EXPIRATION_OVERRIDE_SECONDS);

    expect(signSpy).toHaveBeenCalledWith(payload, {
      secret: TEST_REFRESH_SECRET,
      expiresIn: REFRESH_EXPIRATION_OVERRIDE_SECONDS,
    });
  });
});
