import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { SupportMessageVisibility, SupportTopic, TicketPriority } from '../../domain/enums/support.enums';

const trimString = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

export class ReplySupportTicketDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH)
  body!: string;
}

export class AdminReplySupportTicketDto extends ReplySupportTicketDto {
  @IsEnum(SupportMessageVisibility)
  visibility!: SupportMessageVisibility;
}

export class ReopenSupportTicketDto {}

export class ConfirmSupportTicketTriageDto {
  @IsEnum(SupportTopic)
  topic!: SupportTopic;

  @IsEnum(TicketPriority)
  priority!: TicketPriority;
}

export class AssignSupportTicketDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  assigneeId!: string;

  @IsOptional()
  @IsBoolean()
  capacityOverridden = false;

  @ValidateIf((request: AssignSupportTicketDto) => request.capacityOverridden || request.reason !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  reason?: string;
}

export class ResolveSupportTicketDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  resolutionSummary!: string;
}
