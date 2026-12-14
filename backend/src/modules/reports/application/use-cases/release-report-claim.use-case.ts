import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { REPORT_ERROR_MESSAGES } from '../../domain/constants/report-error-messages.constant';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { ReportSummaryResponseDto } from '../dtos/report-response.dto';
import { AdminClaimCommand, IReleaseReportClaimUseCase } from '../interfaces/report-use-cases.interface';
import { ReportDtoMapper } from '../mappers/report-dto.mapper';

@Injectable()
export class ReleaseReportClaimUseCase implements IReleaseReportClaimUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: IReportRepository,
  ) {}

  public async execute(command: AdminClaimCommand): Promise<ReportSummaryResponseDto> {
    const now = new Date();
    const existing = await this.reportRepository.findById(command.reportId.trim());
    if (!existing) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, REPORT_ERROR_MESSAGES.REPORT_NOT_FOUND);
    }

    existing.releaseClaim(command.adminId, command.isSuperAdmin, now);

    const updated = await this.reportRepository.releaseClaimAtomically(
      existing.id,
      command.adminId.trim(),
      command.isSuperAdmin,
      now,
    );
    if (!updated) {
      throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.REPORT_CLAIM_CONFLICT);
    }

    return ReportDtoMapper.toSummaryResponseDto(updated);
  }
}
