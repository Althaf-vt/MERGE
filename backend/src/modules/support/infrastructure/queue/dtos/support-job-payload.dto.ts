import { IsEnum, IsMongoId } from 'class-validator';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';

export class SupportTicketJobPayloadDto {
  @IsMongoId()
  ticketId: string;
}

export class SupportPoolDrainJobPayloadDto {
  @IsEnum(SupportRoutingPoolKey)
  poolKey: SupportRoutingPoolKey;
}

export class SupportAttachmentScanJobPayloadDto {
  @IsMongoId()
  ticketId: string;

  @IsMongoId()
  messageId: string;
}
