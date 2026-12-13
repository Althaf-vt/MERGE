import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { AttachmentScanStatus, SupportMessageVisibility, SupportSenderType } from '../../../domain/enums/support.enums';
import { SupportAttachmentMeta } from '../../../domain/interfaces/support-message.types';

export type SupportMessageDocument = SupportMessageSchemaClass & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'support_messages' })
export class SupportMessageSchemaClass {
  @Prop({ type: String, required: true, index: true })
  ticketId: string;

  @Prop({ type: String, enum: SupportMessageVisibility, required: true })
  visibility: SupportMessageVisibility;

  @Prop({ type: String, enum: SupportSenderType, required: true })
  senderType: SupportSenderType;

  @Prop({ type: String, default: null })
  senderId: string | null;

  @Prop({ type: String, required: true })
  senderDisplayAlias: string;

  @Prop({ type: String, required: true })
  body: string;

  @Prop({
    type: [
      {
        s3Key: { type: String, required: true },
        fileName: { type: String, required: true },
        mimeType: { type: String, required: true },
        sizeBytes: { type: Number, required: true },
        scanStatus: { type: String, enum: AttachmentScanStatus, required: true },
      },
    ],
    default: [],
    _id: false,
  })
  attachments: SupportAttachmentMeta[];

  createdAt: Date;
}

export const SupportMessageSchema = SchemaFactory.createForClass(SupportMessageSchemaClass);

SupportMessageSchema.index({ ticketId: 1, createdAt: 1 });
SupportMessageSchema.index({ 'attachments.scanStatus': 1, createdAt: 1 });
