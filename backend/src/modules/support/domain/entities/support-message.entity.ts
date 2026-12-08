import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';
import { SUPPORT_POLICY } from '../constants/support.constants';
import { AttachmentScanStatus, SupportMessageVisibility, SupportSenderType } from '../enums/support.enums';
import {
  CreateSupportMessageParams,
  SupportAttachmentMeta,
  SupportMessageProps,
  SupportMessageSnapshot,
} from '../interfaces/support-message.types';

export class SupportMessage {
  private readonly _props: SupportMessageProps;

  private constructor(props: SupportMessageProps) {
    this._props = {
      ...props,
      attachments: props.attachments.map((att) => ({ ...att })),
    };
  }

  public static create(params: CreateSupportMessageParams): SupportMessage {
    const body = params.body.trim();
    if (!body) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.MESSAGE_BODY_REQUIRED);
    }
    if (body.length > SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.MESSAGE_BODY_TOO_LONG);
    }

    if (params.senderType === SupportSenderType.ADMIN && !params.senderId?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.SENDER_ID_REQUIRED);
    }

    const attachments = (params.attachments ?? []).map((att) => SupportMessage._validateAttachment(att));
    if (attachments.length > SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TOO_MANY_ATTACHMENTS);
    }

    const alias =
      params.senderType === SupportSenderType.ADMIN && params.visibility === SupportMessageVisibility.PUBLIC
        ? SUPPORT_POLICY.STAFF_PUBLIC_DISPLAY_ALIAS
        : params.senderDisplayAlias?.trim() || params.senderType;

    return new SupportMessage({
      ticketId: params.ticketId.trim(),
      visibility: params.visibility,
      senderType: params.senderType,
      senderId: params.senderId?.trim() || null,
      senderDisplayAlias: alias,
      body,
      attachments,
      createdAt: params.now ?? new Date(),
    });
  }

  public static restore(snapshot: SupportMessageSnapshot): SupportMessage {
    return new SupportMessage(snapshot);
  }

  private static _validateAttachment(attachment: SupportAttachmentMeta): SupportAttachmentMeta {
    const s3Key = attachment.s3Key.trim();
    if (!s3Key) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ATTACHMENT_KEY_REQUIRED);
    }
    const allowedMimes: readonly string[] = SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES;
    if (!allowedMimes.includes(attachment.mimeType)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_ATTACHMENT_TYPE);
    }
    if (attachment.sizeBytes <= 0 || attachment.sizeBytes > SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ATTACHMENT_SIZE_EXCEEDED);
    }

    return {
      s3Key,
      fileName: attachment.fileName.trim(),
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      scanStatus: attachment.scanStatus ?? AttachmentScanStatus.PENDING,
    };
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get ticketId(): string {
    return this._props.ticketId;
  }

  get visibility(): SupportMessageVisibility {
    return this._props.visibility;
  }

  get senderType(): SupportSenderType {
    return this._props.senderType;
  }

  get senderId(): string | null {
    return this._props.senderId;
  }

  get senderDisplayAlias(): string {
    return this._props.senderDisplayAlias;
  }

  get body(): string {
    return this._props.body;
  }

  get attachments(): SupportAttachmentMeta[] {
    return this._props.attachments.map((att) => ({ ...att }));
  }

  get createdAt(): Date {
    return new Date(this._props.createdAt);
  }

  public toJSON(): SupportMessageSnapshot {
    return {
      ...this._props,
      attachments: this.attachments,
      createdAt: new Date(this._props.createdAt),
    };
  }
}
