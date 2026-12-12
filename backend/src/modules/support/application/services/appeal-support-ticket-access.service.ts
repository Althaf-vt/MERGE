import { Inject, Injectable } from '@nestjs/common';
import {
  ISupportAppealTokenService,
  SUPPORT_APPEAL_TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/support-appeal-token.interface';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_RATE_LIMIT_SCOPES } from '../../domain/constants/support.constants';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  SUPPORT_APPEAL_TICKET_CONFIG,
  SupportAppealTicketConfig,
} from '../interfaces/appeal-support-ticket.use-cases.interface';
import { IAppealSupportTicketAccessService } from '../interfaces/appeal-support-ticket-access.interface';
import { ISupportRateLimiter, SUPPORT_RATE_LIMITER } from '../interfaces/support-rate-limiter.interface';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';

@Injectable()
export class AppealSupportTicketAccessService implements IAppealSupportTicketAccessService {
  constructor(
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokens: ISupportAppealTokenService,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_RATE_LIMITER) private readonly _rateLimiter: ISupportRateLimiter,
    @Inject(SUPPORT_APPEAL_TICKET_CONFIG) private readonly _config: SupportAppealTicketConfig,
  ) {}

  public async getAuthorizedTicket(ticketCode: string, trackingToken: string): Promise<SupportTicket> {
    const normalizedTicketCode = ticketCode.trim();
    const tokenPayload = this._appealTokens.verifyToken(trackingToken);
    if (
      !normalizedTicketCode ||
      !tokenPayload ||
      tokenPayload.scope !== 'TICKET_ACCESS' ||
      tokenPayload.ticketCode !== normalizedTicketCode
    ) {
      throw new DomainException(ErrorCode.TOKEN_INVALID, SUPPORT_ERROR_MESSAGES.APPEAL_TOKEN_INVALID);
    }

    const rateLimit = await this._rateLimiter.consume(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_ACCESS,
      tokenPayload.email,
      this._config.rateLimitMaxRequests,
      this._config.rateLimitWindowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, SUPPORT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }

    const ticket = await this._tickets.findByTicketCode(normalizedTicketCode);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    ticket.assertRequestedByEmail(tokenPayload.email);
    return ticket;
  }
}
