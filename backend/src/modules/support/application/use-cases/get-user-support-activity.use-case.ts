import { Inject, Injectable } from '@nestjs/common';
import { SUPPORT_PAGINATION_DEFAULTS } from '../../domain/constants/support.constants';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { IGetUserSupportActivityUseCase } from '../interfaces/get-user-support-activity.use-case.interface';
import { SupportUserActivityTicketDto } from '../interfaces/support-user-activity-facade.interface';
import { SupportUserActivityFacadeMapper } from '../mappers/support-user-activity-facade.mapper';

@Injectable()
export class GetUserSupportActivityUseCase implements IGetUserSupportActivityUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY)
    private readonly _supportTicketRepository: ISupportTicketRepository,
  ) {}

  async execute(
    userId: string,
    limit: number = SUPPORT_PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  ): Promise<SupportUserActivityTicketDto[]> {
    const boundedLimit = Math.min(
      Math.max(SUPPORT_PAGINATION_DEFAULTS.MIN_LIMIT, Math.floor(limit)),
      SUPPORT_PAGINATION_DEFAULTS.MAX_LIMIT,
    );
    const result = await this._supportTicketRepository.findUserPage({
      userId,
      page: SUPPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE,
      limit: boundedLimit,
    });
    return SupportUserActivityFacadeMapper.toDtoList(result.items);
  }
}
