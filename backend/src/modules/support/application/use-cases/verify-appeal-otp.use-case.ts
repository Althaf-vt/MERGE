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
  IVerifyAppealOtpUseCase,
  SUPPORT_APPEAL_OTP_CONFIG,
  SupportAppealOtpConfig,
  VerifyAppealOtpCommand,
} from '../interfaces/appeal-otp.use-cases.interface';
import { ISupportAppealOtpStore, SUPPORT_APPEAL_OTP_STORE } from '../interfaces/support-appeal-otp-store.interface';
import { ISupportRateLimiter, SUPPORT_RATE_LIMITER } from '../interfaces/support-rate-limiter.interface';
import { SupportAppealOtpVerificationResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportAppealOtpResponseAssembler } from '../mappers/support-appeal-otp-response.assembler';

@Injectable()
export class VerifyAppealOtpUseCase implements IVerifyAppealOtpUseCase {
  constructor(
    @Inject(SUPPORT_RATE_LIMITER) private readonly _rateLimiter: ISupportRateLimiter,
    @Inject(SUPPORT_APPEAL_OTP_STORE) private readonly _otpStore: ISupportAppealOtpStore,
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokens: ISupportAppealTokenService,
    @Inject(SUPPORT_APPEAL_OTP_CONFIG) private readonly _config: SupportAppealOtpConfig,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
  ) {}

  public async execute(command: VerifyAppealOtpCommand): Promise<SupportAppealOtpVerificationResponseDto> {
    const email = command.email.trim().toLowerCase();
    const rateLimit = await this._rateLimiter.consume(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_OTP_VERIFY,
      email,
      this._config.rateLimitMaxRequests,
      this._config.rateLimitWindowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, SUPPORT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }

    const isVerified = await this._otpStore.verify(email, command.otp.trim());
    if (!isVerified) {
      throw new DomainException(ErrorCode.OTP_INVALID, SUPPORT_ERROR_MESSAGES.APPEAL_OTP_INVALID);
    }

    const ticketCode = command.ticketCode === undefined ? undefined : command.ticketCode.trim();
    const appealToken =
      ticketCode === undefined
        ? this._appealTokens.signToken({ email, scope: 'INTAKE' })
        : await this._createTicketAccessToken(email, ticketCode);
    await this._otpStore.delete(email);
    return SupportAppealOtpResponseAssembler.toVerificationResponseDto(appealToken);
  }

  private async _createTicketAccessToken(email: string, ticketCode: string): Promise<string> {
    const ticket = await this._tickets.findByTicketCode(ticketCode);
    if (!ticket) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN);
    }
    ticket.assertRequestedByEmail(email);
    return this._appealTokens.signToken({
      email,
      scope: 'TICKET_ACCESS',
      ticketCode: ticket.ticketCode,
    });
  }
}
