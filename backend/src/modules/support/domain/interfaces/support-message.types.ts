import { AttachmentScanStatus, SupportMessageVisibility, SupportSenderType } from '../enums/support.enums';

export interface SupportAttachmentMeta {
  s3Key: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: AttachmentScanStatus;
}

export interface SupportMessageProps {
  id?: string;
  ticketId: string;
  visibility: SupportMessageVisibility;
  senderType: SupportSenderType;
  senderId: string | null;
  senderDisplayAlias: string;
  body: string;
  attachments: SupportAttachmentMeta[];
  createdAt: Date;
}

export interface SupportMessageSnapshot {
  id?: string;
  ticketId: string;
  visibility: SupportMessageVisibility;
  senderType: SupportSenderType;
  senderId: string | null;
  senderDisplayAlias: string;
  body: string;
  attachments: SupportAttachmentMeta[];
  createdAt: Date;
}

export interface CreateSupportMessageParams {
  ticketId: string;
  visibility: SupportMessageVisibility;
  senderType: SupportSenderType;
  senderId?: string | null;
  senderDisplayAlias?: string;
  body: string;
  attachments?: SupportAttachmentMeta[];
  now?: Date;
}
