import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { REPORT_ERROR_MESSAGES } from '../../domain/constants/report-error-messages.constant';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { ReportSummaryResponseDto } from '../dtos/report-response.dto';
import { AdminClaimCommand, ITakeoverReportClaimUseCase } from '../interfaces/report-use-cases.interface';
import { ReportDtoMapper } from '../mappers/report-dto.mapper';

@Injectable()
export class TakeoverReportClaimUseCase implements ITakeoverReportClaimUseCase {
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

    const expectedVersion = existing.version;
    existing.takeoverClaim(command.adminId, command.isSuperAdmin, now);

    const updated = await this.reportRepository.takeoverClaimAtomically(
      existing.id,
      command.adminId.trim(),
      expectedVersion,
      now,
    );
    if (!updated) {
      throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.REPORT_CLAIM_CONFLICT);
    }

    return ReportDtoMapper.toSummaryResponseDto(updated);
  }
}
