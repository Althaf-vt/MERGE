import { Inject, Injectable } from '@nestjs/common';
import {
  BILLING_METRICS_FACADE,
  IBillingMetricsFacade,
} from '../../../billing/application/interfaces/billing-metrics-facade.interface';
import { DashboardDateRange } from '../../domain/value-objects/dashboard-date-range.vo';
import { AdminDashboardFilterQueryDto } from '../dtos/admin-dashboard-filter.dto';
import { AdminRevenueMetricsResponseDto } from '../dtos/admin-dashboard.dto';
import { IGetAdminRevenueMetricsUseCase } from '../interfaces/admin-dashboard.use-cases.interface';
import { AdminDashboardDtoMapper } from '../mappers/admin-dashboard-dto.mapper';

@Injectable()
export class GetAdminRevenueMetricsUseCase implements IGetAdminRevenueMetricsUseCase {
  constructor(
    @Inject(BILLING_METRICS_FACADE)
    private readonly _billingMetricsFacade: IBillingMetricsFacade,
  ) {}

  async execute(filter?: AdminDashboardFilterQueryDto): Promise<AdminRevenueMetricsResponseDto> {
    const dateRange = DashboardDateRange.fromFilter(filter);
    const metrics = await this._billingMetricsFacade.getDashboardMetrics({
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
    });
    return AdminDashboardDtoMapper.toRevenueResponseDto(metrics, dateRange, new Date());
  }
}
