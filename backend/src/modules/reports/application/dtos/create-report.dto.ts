import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { REPORT_POLICY } from '../../domain/constants/report.constants';
import { ReportReason, ReportSource } from '../../domain/enums/report.enums';

export class CreateReportDto {
  @IsString()
  @IsNotEmpty()
  public reportedUserId!: string;

  @IsEnum(ReportSource)
  public source!: ReportSource;

  @ValidateIf((dto: CreateReportDto) => dto.source !== ReportSource.PROFILE)
  @IsString()
  @IsNotEmpty()
  public sourceRefId?: string;

  @IsEnum(ReportReason)
  public reason!: ReportReason;

  @ValidateIf(
    (dto: CreateReportDto) =>
      dto.source === ReportSource.AUDIO_CALL ||
      dto.source === ReportSource.VIDEO_CALL ||
      dto.reason === ReportReason.OTHER ||
      dto.description !== undefined,
  )
  @IsString()
  @MinLength(REPORT_POLICY.DESCRIPTION_MIN_LENGTH)
  @MaxLength(REPORT_POLICY.DESCRIPTION_MAX_LENGTH)
  public description?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return false;
  })
  @IsBoolean()
  public blockUser?: boolean;
}
