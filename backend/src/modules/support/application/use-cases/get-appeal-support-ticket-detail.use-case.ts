import { Inject, Injectable } from '@nestjs/common';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  APPEAL_SUPPORT_TICKET_ACCESS_SERVICE,
  IAppealSupportTicketAccessService,
} from '../interfaces/appeal-support-ticket-access.interface';
import { IGetAppealSupportTicketDetailUseCase } from '../interfaces/appeal-support-ticket.use-cases.interface';
import { AppealSupportTicketDetailResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportMessageDtoMapper } from '../mappers/support-message-dto.mapper';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';
import { AppealSupportTicketResponseAssembler } from '../mappers/appeal-support-ticket-response.assembler';

@Injectable()
export class GetAppealSupportTicketDetailUseCase implements IGetAppealSupportTicketDetailUseCase {
  constructor(
    @Inject(APPEAL_SUPPORT_TICKET_ACCESS_SERVICE) private readonly _appealAccess: IAppealSupportTicketAccessService,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
  ) {}

  public async execute(ticketCode: string, trackingToken: string): Promise<AppealSupportTicketDetailResponseDto> {
    const ticket = await this._appealAccess.getAuthorizedTicket(ticketCode, trackingToken);
    const messages = await this._messages.findByTicketId(ticket.id ?? '', false);
    return AppealSupportTicketResponseAssembler.toDetailResponseDto(
      SupportTicketDtoMapper.toDetailResponseDto(ticket),
      SupportMessageDtoMapper.toResponseDtoList(messages),
    );
  }
}
