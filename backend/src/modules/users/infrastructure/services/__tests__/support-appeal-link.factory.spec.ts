import { ISupportAppealTokenService } from '../../../../../shared/domain/interfaces/support-appeal-token.interface';
import { SupportAppealLinkFactory } from '../support-appeal-link.factory';

describe('SupportAppealLinkFactory', () => {
  const originalFrontendUrl = process.env.FRONTEND_URL;

  afterEach(() => {
    if (originalFrontendUrl === undefined) {
      delete process.env.FRONTEND_URL;
      return;
    }
    process.env.FRONTEND_URL = originalFrontendUrl;
  });

  it('creates a URL-encoded signed intake appeal link using the configured frontend URL', () => {
    process.env.FRONTEND_URL = 'https://app.example.com///';
    const signToken = jest.fn().mockReturnValue('signed token+/=');
    const tokens: ISupportAppealTokenService = {
      signToken,
      verifyToken: jest.fn().mockReturnValue(null),
    };
    const factory = new SupportAppealLinkFactory(tokens);

    const url = factory.createIntakeAppealLink('appeal-user@example.com');

    expect(signToken).toHaveBeenCalledWith({
      email: 'appeal-user@example.com',
      scope: 'INTAKE',
    });
    expect(url).toBe('https://app.example.com/support/appeal?token=signed%20token%2B%2F%3D');
  });
});
