export const SCAN_SUPPORT_ATTACHMENT_USE_CASE = 'SCAN_SUPPORT_ATTACHMENT_USE_CASE';

export interface ScanSupportAttachmentCommand {
  readonly ticketId: string;
  readonly messageId: string;
}

export interface ScanSupportAttachmentResult {
  readonly scannedCount: number;
  readonly cleanCount: number;
  readonly quarantinedCount: number;
}

export interface IScanSupportAttachmentUseCase {
  execute(command: ScanSupportAttachmentCommand): Promise<ScanSupportAttachmentResult>;
}
