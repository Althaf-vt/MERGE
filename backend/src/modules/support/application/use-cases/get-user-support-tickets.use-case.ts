import { Inject, Injectable } from '@nestjs/common';
import { PaginatedSupportTicketResponseDto } from '../dtos/support-ticket-response.dto';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { SupportTicketPageQuery } from '../../domain/interfaces/support-ticket.types';
import { IGetUserSupportTicketsUseCase } from '../interfaces/user-support-ticket.use-cases.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';

@Injectable()
export class GetUserSupportTicketsUseCase implements IGetUserSupportTicketsUseCase {
  constructor(@Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository) {}

  public async execute(userId: string, query: SupportTicketPageQuery): Promise<PaginatedSupportTicketResponseDto> {
    const page = await this._tickets.findUserPage({ ...query, userId });
    return SupportTicketDtoMapper.toPaginatedSummaryResponseDto(page);
  }
}
