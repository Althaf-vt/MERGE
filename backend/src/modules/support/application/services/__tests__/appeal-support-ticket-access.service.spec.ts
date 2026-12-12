import { Test } from '@nestjs/testing';
import { SUPPORT_APPEAL_TOKEN_SERVICE } from '../../../../../shared/domain/interfaces/support-appeal-token.interface';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SUPPORT_RATE_LIMIT_SCOPES } from '../../../domain/constants/support.constants';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  SUPPORT_APPEAL_TICKET_CONFIG,
  SupportAppealTicketConfig,
} from '../../interfaces/appeal-support-ticket.use-cases.interface';
import { SUPPORT_RATE_LIMITER } from '../../interfaces/support-rate-limiter.interface';
import { AppealSupportTicketAccessService } from '../appeal-support-ticket-access.service';

describe('AppealSupportTicketAccessService', () => {
  const ticketCode = 'MRG-TKT-APPEAL';
  const config: SupportAppealTicketConfig = { rateLimitMaxRequests: 10, rateLimitWindowSeconds: 900 };
  const allowed = { allowed: true, remaining: 9, retryAfterSeconds: 0 };

  function makeTicket(email = 'requester@example.com'): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode,
      userId: null,
      requesterEmail: email,
      submissionChannel: SubmissionChannel.PUBLIC_OTP,
      idempotencyKey: 'appeal-access',
      subject: 'Appeal request',
      description: 'Please review this appeal.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: '507f1f77bcf86cd799439011' });
  }

  async function createService(options?: {
    payload?: { email: string; scope: 'INTAKE' | 'TICKET_ACCESS'; ticketCode: string | null } | null;
    ticket?: SupportTicket | null;
    allowed?: boolean;
  }) {
    const tokens = {
      signToken: jest.fn(),
      verifyToken: jest
        .fn()
        .mockReturnValue(options?.payload ?? { email: 'requester@example.com', scope: 'TICKET_ACCESS', ticketCode }),
    };
    const tickets = { findByTicketCode: jest.fn().mockResolvedValue(options?.ticket ?? makeTicket()) };
    const limiter = {
      consume: jest.fn().mockResolvedValue({
        ...allowed,
        allowed: options?.allowed ?? true,
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        AppealSupportTicketAccessService,
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: tokens },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_RATE_LIMITER, useValue: limiter },
        { provide: SUPPORT_APPEAL_TICKET_CONFIG, useValue: config },
      ],
    }).compile();

    return { service: moduleRef.get(AppealSupportTicketAccessService), tokens, tickets, limiter };
  }

  it('validates ticket-access scope and email ownership before returning the ticket', async () => {
    const fixture = await createService();
    const ticket = await fixture.service.getAuthorizedTicket(ticketCode, 'tracking-token');

    expect(ticket.ticketCode).toBe(ticketCode);
    expect(fixture.tokens.verifyToken).toHaveBeenCalledWith('tracking-token');
    expect(fixture.limiter.consume).toHaveBeenCalledWith(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_ACCESS,
      'requester@example.com',
      config.rateLimitMaxRequests,
      config.rateLimitWindowSeconds,
    );
    expect(fixture.tickets.findByTicketCode).toHaveBeenCalledWith(ticketCode);
  });

  it('rejects invalid scopes or ticket-code mismatches before rate limiting', async () => {
    const wrongScope = await createService({
      payload: { email: 'requester@example.com', scope: 'INTAKE', ticketCode: null },
    });
    await expect(wrongScope.service.getAuthorizedTicket(ticketCode, 'intake-token')).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
      message: SUPPORT_ERROR_MESSAGES.APPEAL_TOKEN_INVALID,
    });
    expect(wrongScope.limiter.consume).not.toHaveBeenCalled();

    const wrongTicket = await createService({
      payload: { email: 'requester@example.com', scope: 'TICKET_ACCESS', ticketCode: 'MRG-TKT-OTHER' },
    });
    await expect(wrongTicket.service.getAuthorizedTicket(ticketCode, 'other-ticket-token')).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
    });
    expect(wrongTicket.tickets.findByTicketCode).not.toHaveBeenCalled();
  });

  it('rejects a valid token whose email does not own the ticket', async () => {
    const fixture = await createService({
      payload: { email: 'different@example.com', scope: 'TICKET_ACCESS', ticketCode },
    });

    await expect(fixture.service.getAuthorizedTicket(ticketCode, 'wrong-owner-token')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN,
    });
  });

  it('enforces the appeal-access rate limit before looking up a ticket', async () => {
    const fixture = await createService({ allowed: false });

    await expect(fixture.service.getAuthorizedTicket(ticketCode, 'tracking-token')).rejects.toMatchObject({
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
      message: SUPPORT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED,
    });
    expect(fixture.tickets.findByTicketCode).not.toHaveBeenCalled();
  });
});
