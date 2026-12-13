import { SupportTicketAttachmentInput } from '../../application/interfaces/support-ticket-intake.interface';

export class SupportUploadedFilesAdapter {
  public static toAttachmentInputs(
    files?: readonly Express.Multer.File[],
  ): readonly SupportTicketAttachmentInput[] | undefined {
    if (!files?.length) return undefined;

    return files.map((file) => ({
      originalName: file.originalname,
      buffer: file.buffer,
    }));
  }
}
