import { Inject, Injectable } from '@nestjs/common';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { IGetSupportDashboardMetricsUseCase } from '../interfaces/get-support-dashboard-metrics.use-case.interface';
import { FacadeSupportMetricsDto } from '../interfaces/support-metrics-facade.interface';

@Injectable()
export class GetSupportDashboardMetricsUseCase implements IGetSupportDashboardMetricsUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY)
    private readonly _supportTicketRepository: ISupportTicketRepository,
  ) {}

  async execute(): Promise<FacadeSupportMetricsDto> {
    return this._supportTicketRepository.getDashboardMetrics();
  }
}
