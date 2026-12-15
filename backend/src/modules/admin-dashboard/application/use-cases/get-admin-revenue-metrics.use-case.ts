import { Inject, Injectable } from '@nestjs/common';
import {
  BILLING_ADMIN_FACADE,
  IBillingAdminFacade,
} from '../../../billing/application/interfaces/billing-facades.interface';
import { AdminRevenueMetricsResponseDto } from '../dtos/admin-dashboard.dto';
import { IGetAdminRevenueMetricsUseCase } from '../interfaces/admin-dashboard.use-cases.interface';
import { AdminDashboardDtoMapper } from '../mappers/admin-dashboard-dto.mapper';

@Injectable()
export class GetAdminRevenueMetricsUseCase implements IGetAdminRevenueMetricsUseCase {
  constructor(
    @Inject(BILLING_ADMIN_FACADE)
    private readonly _billingAdminFacade: IBillingAdminFacade,
  ) {}

  async execute(): Promise<AdminRevenueMetricsResponseDto> {
    const metrics = await this._billingAdminFacade.getDashboardMetrics();
    return AdminDashboardDtoMapper.toRevenueResponseDto(metrics, new Date());
  }
}
