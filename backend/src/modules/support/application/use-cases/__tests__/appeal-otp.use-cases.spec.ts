import { Test } from '@nestjs/testing';
import { EMAIL_SERVICE } from '../../../../../shared/domain/interfaces/email-service.interface';
import { SUPPORT_APPEAL_TOKEN_SERVICE } from '../../../../../shared/domain/interfaces/support-appeal-token.interface';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { EmailTemplates } from '../../../../../shared/infrastructure/email/templates/email.templates';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SUPPORT_RATE_LIMIT_SCOPES } from '../../../domain/constants/support.constants';
import { SUPPORT_APPEAL_OTP_CONFIG } from '../../interfaces/appeal-otp.use-cases.interface';
import { SUPPORT_APPEAL_OTP_STORE } from '../../interfaces/support-appeal-otp-store.interface';
import { SUPPORT_RATE_LIMITER } from '../../interfaces/support-rate-limiter.interface';
import { RequestAppealOtpUseCase } from '../request-appeal-otp.use-case';
import { VerifyAppealOtpUseCase } from '../verify-appeal-otp.use-case';

describe('Support appeal OTP use cases', () => {
  const config = {
    otpTtlSeconds: 600,
    rateLimitMaxRequests: 10,
    rateLimitWindowSeconds: 900,
  };
  const allowed = { allowed: true, remaining: 9, retryAfterSeconds: 0 };
  const limited = { allowed: false, remaining: 0, retryAfterSeconds: 60 };

  it('states the configured OTP expiry in the support email', () => {
    expect(EmailTemplates.supportOtp('123456', 300).text).toContain('expires in 300 seconds');
  });

  it('rate limits before storing and emailing a cryptographically generated OTP', async () => {
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const otpStore = { store: jest.fn().mockResolvedValue(undefined), verify: jest.fn(), delete: jest.fn() };
    const email = {
      sendSupportOtpEmail: jest.fn<Promise<void>, [string, string, number]>(() => Promise.resolve()),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        RequestAppealOtpUseCase,
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: EMAIL_SERVICE, useValue: email },
        { provide: SUPPORT_APPEAL_OTP_CONFIG, useValue: config },
      ],
    }).compile();

    await moduleRef.get(RequestAppealOtpUseCase).execute({ email: '  User@Example.com ' });

    const otp = email.sendSupportOtpEmail.mock.calls[0][1];
    expect(otp).toMatch(/^\d{6}$/);
    expect(limiter.consume).toHaveBeenCalledWith(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_OTP_REQUEST,
      'user@example.com',
      config.rateLimitMaxRequests,
      config.rateLimitWindowSeconds,
    );
    expect(otpStore.store).toHaveBeenCalledWith('user@example.com', otp, config.otpTtlSeconds);
    expect(email.sendSupportOtpEmail).toHaveBeenCalledWith('user@example.com', otp, config.otpTtlSeconds);
  });

  it('does not store or send an OTP when the request rate limit is exhausted', async () => {
    const limiter = { consume: jest.fn().mockResolvedValue(limited) };
    const otpStore = { store: jest.fn(), verify: jest.fn(), delete: jest.fn() };
    const email = { sendSupportOtpEmail: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        RequestAppealOtpUseCase,
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: EMAIL_SERVICE, useValue: email },
        { provide: SUPPORT_APPEAL_OTP_CONFIG, useValue: config },
      ],
    }).compile();

    await expect(moduleRef.get(RequestAppealOtpUseCase).execute({ email: 'user@example.com' })).rejects.toMatchObject({
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
      message: SUPPORT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED,
    });
    expect(otpStore.store).not.toHaveBeenCalled();
    expect(email.sendSupportOtpEmail).not.toHaveBeenCalled();
  });

  it('deletes the stored OTP if email delivery fails', async () => {
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const otpStore = { store: jest.fn().mockResolvedValue(undefined), verify: jest.fn(), delete: jest.fn() };
    const email = {
      sendSupportOtpEmail: jest.fn<Promise<void>, [string, string, number]>(() =>
        Promise.reject(new Error('email delivery failed')),
      ),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        RequestAppealOtpUseCase,
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: EMAIL_SERVICE, useValue: email },
        { provide: SUPPORT_APPEAL_OTP_CONFIG, useValue: config },
      ],
    }).compile();

    await expect(moduleRef.get(RequestAppealOtpUseCase).execute({ email: 'user@example.com' })).rejects.toThrow(
      'email delivery failed',
    );
    expect(otpStore.delete).toHaveBeenCalledWith('user@example.com');
  });

  it('issues a signed intake token and consumes the OTP after successful verification', async () => {
    const order: string[] = [];
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const otpStore = {
      store: jest.fn(),
      verify: jest.fn().mockResolvedValue(true),
      delete: jest.fn(() => {
        order.push('delete');
        return Promise.resolve();
      }),
    };
    const appealTokens = {
      signToken: jest.fn(() => {
        order.push('sign');
        return 'signed-appeal-token';
      }),
      verifyToken: jest.fn(),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        VerifyAppealOtpUseCase,
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: appealTokens },
        { provide: SUPPORT_APPEAL_OTP_CONFIG, useValue: config },
      ],
    }).compile();

    const result = await moduleRef.get(VerifyAppealOtpUseCase).execute({
      email: ' User@Example.com ',
      otp: ' 012345 ',
    });

    expect(limiter.consume).toHaveBeenCalledWith(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_OTP_VERIFY,
      'user@example.com',
      config.rateLimitMaxRequests,
      config.rateLimitWindowSeconds,
    );
    expect(otpStore.verify).toHaveBeenCalledWith('user@example.com', '012345');
    expect(appealTokens.signToken).toHaveBeenCalledWith({ email: 'user@example.com', scope: 'INTAKE' });
    expect(order).toEqual(['sign', 'delete']);
    expect(result).toEqual({ verified: true, appealToken: 'signed-appeal-token' });
  });

  it('rejects invalid codes without issuing a token or deleting the stored code', async () => {
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const otpStore = { store: jest.fn(), verify: jest.fn().mockResolvedValue(false), delete: jest.fn() };
    const appealTokens = { signToken: jest.fn(), verifyToken: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        VerifyAppealOtpUseCase,
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: appealTokens },
        { provide: SUPPORT_APPEAL_OTP_CONFIG, useValue: config },
      ],
    }).compile();

    await expect(
      moduleRef.get(VerifyAppealOtpUseCase).execute({ email: 'user@example.com', otp: '000000' }),
    ).rejects.toMatchObject({
      code: ErrorCode.OTP_INVALID,
      message: SUPPORT_ERROR_MESSAGES.APPEAL_OTP_INVALID,
    });
    expect(appealTokens.signToken).not.toHaveBeenCalled();
    expect(otpStore.delete).not.toHaveBeenCalled();
  });

  it('does not check an OTP after the verification rate limit is exhausted', async () => {
    const limiter = { consume: jest.fn().mockResolvedValue(limited) };
    const otpStore = { store: jest.fn(), verify: jest.fn(), delete: jest.fn() };
    const appealTokens = { signToken: jest.fn(), verifyToken: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        VerifyAppealOtpUseCase,
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: appealTokens },
        { provide: SUPPORT_APPEAL_OTP_CONFIG, useValue: config },
      ],
    }).compile();

    await expect(
      moduleRef.get(VerifyAppealOtpUseCase).execute({ email: 'user@example.com', otp: '123456' }),
    ).rejects.toMatchObject({ code: ErrorCode.RATE_LIMIT_EXCEEDED });
    expect(otpStore.verify).not.toHaveBeenCalled();
    expect(appealTokens.signToken).not.toHaveBeenCalled();
  });
});
