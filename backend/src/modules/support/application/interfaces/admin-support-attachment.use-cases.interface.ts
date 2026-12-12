import { SupportAttachmentPresignedUrlResponseDto } from '../dtos/support-ticket-response.dto';

export const PRESIGN_ADMIN_SUPPORT_ATTACHMENT_USE_CASE = 'PRESIGN_ADMIN_SUPPORT_ATTACHMENT_USE_CASE';

export interface PresignAdminSupportAttachmentCommand {
  readonly ticketId: string;
  readonly adminId: string;
  readonly messageId: string;
  readonly attachmentIndex: number;
}

export interface IPresignAdminSupportAttachmentUseCase {
  execute(command: PresignAdminSupportAttachmentCommand): Promise<SupportAttachmentPresignedUrlResponseDto>;
}
