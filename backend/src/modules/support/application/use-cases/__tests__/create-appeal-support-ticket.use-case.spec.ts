import { Test } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SUPPORT_APPEAL_TOKEN_SERVICE } from '../../../../../shared/domain/interfaces/support-appeal-token.interface';
import { SUPPORT_RATE_LIMIT_SCOPES } from '../../../domain/constants/support.constants';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel } from '../../../domain/enums/support.enums';
import { SUPPORT_APPEAL_TICKET_CONFIG } from '../../interfaces/appeal-support-ticket.use-cases.interface';
import { SUPPORT_APPEAL_OTP_STORE } from '../../interfaces/support-appeal-otp-store.interface';
import { SUPPORT_RATE_LIMITER } from '../../interfaces/support-rate-limiter.interface';
import { SUBMIT_SUPPORT_TICKET_CORE_SERVICE } from '../../interfaces/support-ticket-intake.interface';
import { SupportTicketDtoMapper } from '../../mappers/support-ticket-dto.mapper';
import { CreateAppealSupportTicketUseCase } from '../create-appeal-support-ticket.use-case';

describe('CreateAppealSupportTicketUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const ticketCode = 'MRG-TKT-APPEAL';
  const content = { subject: 'Appeal request', description: 'Please review this appeal.' };
  const allowed = { allowed: true, remaining: 9, retryAfterSeconds: 0 };
  const config = { rateLimitMaxRequests: 10, rateLimitWindowSeconds: 900 };

  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode,
      userId: null,
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.PUBLIC_OTP,
      idempotencyKey: 'appeal-request',
      subject: content.subject,
      description: content.description,
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  it('creates an appeal from an intake token and returns a ticket-access tracking token', async () => {
    const ticket = makeTicket();
    const tokens = {
      verifyToken: jest.fn().mockReturnValue({
        email: 'requester@example.com',
        scope: 'INTAKE',
        ticketCode: null,
      }),
      signToken: jest.fn().mockReturnValue('tracking-token'),
    };
    const otpStore = { verify: jest.fn(), delete: jest.fn() };
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const intake = { submit: jest.fn().mockResolvedValue({ ticket, trackingToken: 'tracking-token' }) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateAppealSupportTicketUseCase,
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: tokens },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_TICKET_CONFIG, useValue: config },
        { provide: SUBMIT_SUPPORT_TICKET_CORE_SERVICE, useValue: intake },
      ],
    }).compile();

    const result = await moduleRef.get(CreateAppealSupportTicketUseCase).execute({
      idempotencyKey: 'appeal-idempotency-key',
      content,
      appealToken: 'intake-token',
    });

    expect(limiter.consume).toHaveBeenCalledWith(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_CREATE,
      'requester@example.com',
      10,
      900,
    );
    expect(intake.submit).toHaveBeenCalledWith({
      userId: null,
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.APPEAL_TOKEN,
      idempotencyKey: 'appeal-idempotency-key',
      content,
      attachments: undefined,
    });
    expect(tokens.signToken).not.toHaveBeenCalled();
    expect(otpStore.verify).not.toHaveBeenCalled();
    expect(result).toEqual({
      ticket: SupportTicketDtoMapper.toDetailResponseDto(ticket),
      trackingToken: 'tracking-token',
    });
  });

  it('verifies and consumes an email OTP when creating a public appeal', async () => {
    const order: string[] = [];
    const ticket = makeTicket();
    const tokens = {
      verifyToken: jest.fn().mockReturnValue(null),
      signToken: jest.fn(() => {
        order.push('sign');
        return 'tracking-token';
      }),
    };
    const otpStore = {
      verify: jest.fn().mockResolvedValue(true),
      delete: jest.fn(() => {
        order.push('delete');
        return Promise.resolve();
      }),
    };
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const intake = {
      submit: jest.fn(() => {
        order.push('submit');
        return Promise.resolve({ ticket, trackingToken: 'tracking-token' });
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateAppealSupportTicketUseCase,
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: tokens },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_TICKET_CONFIG, useValue: config },
        { provide: SUBMIT_SUPPORT_TICKET_CORE_SERVICE, useValue: intake },
      ],
    }).compile();

    await moduleRef.get(CreateAppealSupportTicketUseCase).execute({
      idempotencyKey: 'appeal-idempotency-key',
      content,
      email: ' Requester@Example.com ',
      otp: '123456',
    });

    expect(otpStore.verify).toHaveBeenCalledWith('requester@example.com', '123456');
    expect(intake.submit).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, submissionChannel: SubmissionChannel.PUBLIC_OTP }),
    );
    expect(order).toEqual(['submit', 'delete']);
    expect(tokens.signToken).not.toHaveBeenCalled();
  });

  it('rejects an invalid email OTP without creating a ticket or consuming the OTP', async () => {
    const tokens = {
      verifyToken: jest.fn().mockReturnValue(null),
      signToken: jest.fn(),
    };
    const otpStore = { verify: jest.fn().mockResolvedValue(false), delete: jest.fn() };
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const intake = { submit: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateAppealSupportTicketUseCase,
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: tokens },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_TICKET_CONFIG, useValue: config },
        { provide: SUBMIT_SUPPORT_TICKET_CORE_SERVICE, useValue: intake },
      ],
    }).compile();

    await expect(
      moduleRef.get(CreateAppealSupportTicketUseCase).execute({
        idempotencyKey: 'appeal-idempotency-key',
        content,
        email: ' Requester@Example.com ',
        otp: '000000',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.OTP_INVALID });

    expect(limiter.consume).toHaveBeenCalledWith(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_CREATE,
      'requester@example.com',
      config.rateLimitMaxRequests,
      config.rateLimitWindowSeconds,
    );
    expect(otpStore.verify).toHaveBeenCalledWith('requester@example.com', '000000');
    expect(otpStore.delete).not.toHaveBeenCalled();
    expect(intake.submit).not.toHaveBeenCalled();
    expect(tokens.signToken).not.toHaveBeenCalled();
  });

  it('rejects invalid intake tokens and exhausted create limits before ticket intake', async () => {
    const tokens = {
      verifyToken: jest.fn().mockReturnValue({
        email: 'requester@example.com',
        scope: 'TICKET_ACCESS',
        ticketCode,
      }),
      signToken: jest.fn(),
    };
    const otpStore = { verify: jest.fn(), delete: jest.fn() };
    const limiter = { consume: jest.fn().mockResolvedValue(allowed) };
    const intake = { submit: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateAppealSupportTicketUseCase,
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: tokens },
        { provide: SUPPORT_APPEAL_OTP_STORE, useValue: otpStore },
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_TICKET_CONFIG, useValue: config },
        { provide: SUBMIT_SUPPORT_TICKET_CORE_SERVICE, useValue: intake },
      ],
    }).compile();

    await expect(
      moduleRef.get(CreateAppealSupportTicketUseCase).execute({
        idempotencyKey: 'appeal-idempotency-key',
        content,
        appealToken: 'wrong-scope-token',
      }),
    ).rejects.toThrow();
    expect(limiter.consume).not.toHaveBeenCalled();
    expect(intake.submit).not.toHaveBeenCalled();

    tokens.verifyToken.mockReturnValue({
      email: 'requester@example.com',
      scope: 'INTAKE',
      ticketCode: null,
    });
    limiter.consume.mockResolvedValue({ ...allowed, allowed: false });
    await expect(
      moduleRef.get(CreateAppealSupportTicketUseCase).execute({
        idempotencyKey: 'appeal-idempotency-key',
        content,
        appealToken: 'intake-token',
      }),
    ).rejects.toThrow();
    expect(intake.submit).not.toHaveBeenCalled();
  });
});
