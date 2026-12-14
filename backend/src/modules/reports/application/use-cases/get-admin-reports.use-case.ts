import { Inject, Injectable } from '@nestjs/common';
import { REPORT_PAGINATION_DEFAULTS } from '../../domain/constants/report.constants';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { AdminReportQueueResponseDto, GetAdminReportsQueryDto } from '../dtos/admin-report.dto';
import { IGetAdminReportsUseCase } from '../interfaces/report-use-cases.interface';
import { ReportDtoMapper } from '../mappers/report-dto.mapper';

@Injectable()
export class GetAdminReportsUseCase implements IGetAdminReportsUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: IReportRepository,
  ) {}

  public async execute(query: GetAdminReportsQueryDto): Promise<AdminReportQueueResponseDto> {
    const now = new Date();
    const page = query.page ?? REPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? REPORT_PAGINATION_DEFAULTS.DEFAULT_LIMIT;

    const pageResult = await this.reportRepository.findQueuePage({
      page,
      limit,
      status: query.status,
      claimStatus: query.claimStatus,
      severityRank: query.severityRank,
      source: query.source,
      claimedByAdminId: query.claimedByAdminId,
    });

    const targetUserIds = Array.from(new Set(pageResult.items.map((item) => item.reportedUserId)));
    const openCounts = await this.reportRepository.countOpenReportsByTargetIds(targetUserIds);

    return ReportDtoMapper.toAdminQueueResponseDto(pageResult, openCounts, now);
  }
}
