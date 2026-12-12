import { Inject, Injectable } from '@nestjs/common';
import { SupportMessageVisibility, SupportSenderType } from '../../domain/enums/support.enums';
import {
  ISupportMessageReplyCoreService,
  SUPPORT_MESSAGE_REPLY_CORE_SERVICE,
} from '../interfaces/support-message-reply-core.interface';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../interfaces/appeal-support-ticket-access.interface';
import {
  IReplyAppealSupportTicketUseCase,
  ReplyAppealSupportTicketCommand,
} from '../interfaces/appeal-support-ticket.use-cases.interface';
import { SupportMessageResponseDto } from '../dtos/support-ticket-response.dto';

@Injectable()
export class ReplyAppealSupportTicketUseCase implements IReplyAppealSupportTicketUseCase {
  constructor(
    @Inject(APPEAL_SUPPORT_TICKET_ACCESS_SERVICE) private readonly _appealAccess: IAppealSupportTicketAccessService,
    @Inject(SUPPORT_MESSAGE_REPLY_CORE_SERVICE) private readonly _replyCore: ISupportMessageReplyCoreService,
  ) {}

  public async execute(command: ReplyAppealSupportTicketCommand): Promise<SupportMessageResponseDto> {
    const ticket = await this._appealAccess.getAuthorizedTicket(command.ticketCode, command.trackingToken);
    return this._replyCore.reply({
      ticketId: ticket.id ?? '',
      senderType: SupportSenderType.USER,
      senderId: null,
      visibility: SupportMessageVisibility.PUBLIC,
      body: command.body,
      attachments: command.attachments,
    });
  }
}
