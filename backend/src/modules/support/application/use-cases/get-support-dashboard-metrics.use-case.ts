import { Inject, Injectable } from '@nestjs/common';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { IGetSupportDashboardMetricsUseCase } from '../interfaces/get-support-dashboard-metrics.use-case.interface';
import { FacadeSupportMetricsDto } from '../interfaces/support-metrics-facade.interface';
import { SupportMetricsDtoMapper } from '../mappers/support-metrics-dto.mapper';

@Injectable()
export class GetSupportDashboardMetricsUseCase implements IGetSupportDashboardMetricsUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY)
    private readonly _supportTicketRepository: ISupportTicketRepository,
  ) {}

  async execute(): Promise<FacadeSupportMetricsDto> {
    const snapshot = await this._supportTicketRepository.getDashboardMetrics();
    return SupportMetricsDtoMapper.toFacadeDto(snapshot);
  }
}
