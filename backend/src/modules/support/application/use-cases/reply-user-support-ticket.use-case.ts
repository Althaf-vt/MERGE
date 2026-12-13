import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportMessageVisibility, SupportSenderType } from '../../domain/enums/support.enums';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportMessageReplyCoreService,
  SUPPORT_MESSAGE_REPLY_CORE_SERVICE,
} from '../interfaces/support-message-reply-core.interface';
import {
  IReplyUserSupportTicketUseCase,
  ReplyUserSupportTicketCommand,
} from '../interfaces/user-support-ticket.use-cases.interface';
import { SupportMessageResponseDto } from '../dtos/support-ticket-response.dto';

@Injectable()
export class ReplyUserSupportTicketUseCase implements IReplyUserSupportTicketUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPLY_CORE_SERVICE) private readonly _replyCore: ISupportMessageReplyCoreService,
  ) {}

  public async execute(command: ReplyUserSupportTicketCommand): Promise<SupportMessageResponseDto> {
    const ticket = await this._tickets.findById(command.ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    ticket.assertOwnedByUser(command.userId);

    return this._replyCore.reply({
      ticketId: command.ticketId,
      senderType: SupportSenderType.USER,
      senderId: command.userId,
      visibility: SupportMessageVisibility.PUBLIC,
      body: command.body,
      attachments: command.attachments,
    });
  }
}
