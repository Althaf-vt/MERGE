import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { IGetUserSupportTicketDetailUseCase } from '../interfaces/user-support-ticket.use-cases.interface';
import { SupportMessageDtoMapper } from '../mappers/support-message-dto.mapper';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';
import { UserSupportTicketResponseAssembler } from '../mappers/user-support-ticket-response.assembler';
import { UserSupportTicketDetailResponseDto } from '../dtos/support-ticket-response.dto';

@Injectable()
export class GetUserSupportTicketDetailUseCase implements IGetUserSupportTicketDetailUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
  ) {}

  public async execute(userId: string, ticketId: string): Promise<UserSupportTicketDetailResponseDto> {
    const ticket = await this._tickets.findById(ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    ticket.assertOwnedByUser(userId);

    const messages = await this._messages.findByTicketId(ticketId, false);
    return UserSupportTicketResponseAssembler.toDetailResponseDto(
      SupportTicketDtoMapper.toDetailResponseDto(ticket),
      SupportMessageDtoMapper.toResponseDtoList(messages),
    );
  }
}
