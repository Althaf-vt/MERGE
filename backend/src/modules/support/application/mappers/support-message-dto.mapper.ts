import { SUPPORT_POLICY } from '../../domain/constants/support.constants';
import { SupportMessage } from '../../domain/entities/support-message.entity';
import { SupportMessageVisibility, SupportSenderType } from '../../domain/enums/support.enums';
import {
  SupportAttachmentPresignedUrlResponseDto,
  SupportAttachmentResponseDto,
  SupportMessageResponseDto,
} from '../dtos/support-ticket-response.dto';

export class SupportMessageDtoMapper {
  public static toResponseDto(message: SupportMessage): SupportMessageResponseDto {
    return {
      id: message.id ?? '',
      ticketId: message.ticketId,
      visibility: message.visibility,
      senderType: message.senderType,
      senderDisplayAlias: SupportMessageDtoMapper._toSafeSenderAlias(message),
      body: message.body,
      attachments: SupportMessageDtoMapper.toAttachmentResponseDtoList(message),
      createdAt: message.createdAt,
    };
  }

  public static toResponseDtoList(messages: readonly SupportMessage[]): SupportMessageResponseDto[] {
    return messages.map((message) => SupportMessageDtoMapper.toResponseDto(message));
  }

  public static toAttachmentResponseDtoList(message: SupportMessage): SupportAttachmentResponseDto[] {
    return message.attachments.map((attachment) => ({
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      scanStatus: attachment.scanStatus,
    }));
  }

  public static toAttachmentPresignedUrlResponseDto(
    url: string,
    expiresInSeconds: number,
  ): SupportAttachmentPresignedUrlResponseDto {
    return { url, expiresInSeconds };
  }

  private static _toSafeSenderAlias(message: SupportMessage): string {
    return message.senderType === SupportSenderType.ADMIN && message.visibility === SupportMessageVisibility.PUBLIC
      ? SUPPORT_POLICY.STAFF_PUBLIC_DISPLAY_ALIAS
      : message.senderDisplayAlias;
  }
}
