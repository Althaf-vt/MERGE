import { Inject, Injectable } from '@nestjs/common';
import {
  ISupportAppealTokenService,
  SUPPORT_APPEAL_TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/support-appeal-token.interface';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_RATE_LIMIT_SCOPES } from '../../domain/constants/support.constants';
import { SubmissionChannel } from '../../domain/enums/support.enums';
import { SUPPORT_APPEAL_OTP_STORE, ISupportAppealOtpStore } from '../interfaces/support-appeal-otp-store.interface';
import {
  CreateAppealSupportTicketCommand,
  ICreateAppealSupportTicketUseCase,
  SUPPORT_APPEAL_TICKET_CONFIG,
  SupportAppealTicketConfig,
} from '../interfaces/appeal-support-ticket.use-cases.interface';
import {
  ISubmitSupportTicketCoreService,
  SUBMIT_SUPPORT_TICKET_CORE_SERVICE,
} from '../interfaces/support-ticket-intake.interface';
import { ISupportRateLimiter, SUPPORT_RATE_LIMITER } from '../interfaces/support-rate-limiter.interface';
import { AppealSupportTicketResponseAssembler } from '../mappers/appeal-support-ticket-response.assembler';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';
import { AppealSupportTicketCreatedResponseDto } from '../dtos/support-ticket-response.dto';

@Injectable()
export class CreateAppealSupportTicketUseCase implements ICreateAppealSupportTicketUseCase {
  constructor(
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokens: ISupportAppealTokenService,
    @Inject(SUPPORT_APPEAL_OTP_STORE) private readonly _otpStore: ISupportAppealOtpStore,
    @Inject(SUPPORT_RATE_LIMITER) private readonly _rateLimiter: ISupportRateLimiter,
    @Inject(SUPPORT_APPEAL_TICKET_CONFIG) private readonly _config: SupportAppealTicketConfig,
    @Inject(SUBMIT_SUPPORT_TICKET_CORE_SERVICE) private readonly _intake: ISubmitSupportTicketCoreService,
  ) {}

  public async execute(command: CreateAppealSupportTicketCommand): Promise<AppealSupportTicketCreatedResponseDto> {
    const appealToken = command.appealToken?.trim();
    const hasAppealToken = Boolean(appealToken);
    let email: string;

    if (appealToken) {
      const payload = this._appealTokens.verifyToken(appealToken);
      if (!payload || payload.scope !== 'INTAKE') {
        throw new DomainException(ErrorCode.TOKEN_INVALID, SUPPORT_ERROR_MESSAGES.APPEAL_TOKEN_INVALID);
      }
      email = payload.email;
    } else {
      if (!command.email?.trim() || !command.otp?.trim()) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.APPEAL_VERIFICATION_REQUIRED);
      }
      email = command.email.trim().toLowerCase();
    }

    const rateLimit = await this._rateLimiter.consume(
      SUPPORT_RATE_LIMIT_SCOPES.APPEAL_CREATE,
      email,
      this._config.rateLimitMaxRequests,
      this._config.rateLimitWindowSeconds,
    );
    if (!rateLimit.allowed) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, SUPPORT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }

    if (!hasAppealToken && !(await this._otpStore.verify(email, command.otp?.trim() ?? ''))) {
      throw new DomainException(ErrorCode.OTP_INVALID, SUPPORT_ERROR_MESSAGES.APPEAL_OTP_INVALID);
    }

    const ticket = await this._intake.submit({
      userId: null,
      requesterEmail: email,
      submissionChannel: hasAppealToken ? SubmissionChannel.APPEAL_TOKEN : SubmissionChannel.PUBLIC_OTP,
      idempotencyKey: command.idempotencyKey,
      content: command.content,
      attachments: command.attachments,
    });
    const trackingToken = this._appealTokens.signToken({
      email,
      scope: 'TICKET_ACCESS',
      ticketCode: ticket.ticketCode,
    });

    if (!hasAppealToken) {
      await this._otpStore.delete(email);
    }

    return AppealSupportTicketResponseAssembler.toCreatedResponseDto(
      SupportTicketDtoMapper.toDetailResponseDto(ticket),
      trackingToken,
    );
  }
}
