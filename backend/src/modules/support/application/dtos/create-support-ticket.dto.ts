import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsJWT,
  IsMongoId,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { SUPPORT_POLICY, SUPPORT_APPEAL_OTP_LENGTH } from '../../domain/constants/support.constants';
import { TicketCategory } from '../../domain/enums/support.enums';

const trimString = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
const hasAppealToken = (request: CreateAppealSupportTicketDto): boolean =>
  typeof request.appealToken === 'string' && request.appealToken.trim().length > 0;

export class SupportRelatedEntityRefDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  entityType!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  entityId!: string;
}

export abstract class SupportTicketContentDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SUPPORT_POLICY.SUBJECT_MAX_LENGTH)
  subject!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SUPPORT_POLICY.DESCRIPTION_MAX_LENGTH)
  description!: string;

  @IsOptional()
  @IsEnum(TicketCategory)
  hintCategory?: TicketCategory;

  @IsOptional()
  @Transform(trimString)
  @IsMongoId()
  parentTicketId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SupportRelatedEntityRefDto)
  relatedEntityRef?: SupportRelatedEntityRefDto;
}

export class CreateSupportTicketDto extends SupportTicketContentDto {}

export class RequestSupportAppealOtpDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email!: string;
}

export class VerifySupportAppealOtpDto extends RequestSupportAppealOtpDto {
  @IsNumberString()
  @Length(SUPPORT_APPEAL_OTP_LENGTH, SUPPORT_APPEAL_OTP_LENGTH)
  otp!: string;

  @ValidateIf((request: VerifySupportAppealOtpDto) => request.ticketCode !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  ticketCode?: string;
}

export class CreateAppealSupportTicketDto extends SupportTicketContentDto {
  @ValidateIf((request: CreateAppealSupportTicketDto) => !hasAppealToken(request))
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email?: string;

  @ValidateIf((request: CreateAppealSupportTicketDto) => !hasAppealToken(request))
  @IsNumberString()
  @Length(SUPPORT_APPEAL_OTP_LENGTH, SUPPORT_APPEAL_OTP_LENGTH)
  otp?: string;

  @IsOptional()
  @Transform(trimString)
  @IsJWT()
  appealToken?: string;
}
