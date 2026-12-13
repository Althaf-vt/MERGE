import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IPrivateS3StorageService } from '../../../../../shared/domain/interfaces/private-s3-storage.interface';
import { AttachmentScanStatus } from '../../../domain/enums/support.enums';
import { SupportAttachmentStorageService } from '../support-attachment-storage.service';

describe('SupportAttachmentStorageService', () => {
  function makePrivateS3(overrides?: Partial<IPrivateS3StorageService>): IPrivateS3StorageService {
    return {
      uploadPrivateFile: jest.fn().mockResolvedValue({
        key: 'support-attachments/ticket-1/uuid.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 4,
      }),
      getPrivateFileBuffer: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4')),
      getPresignedUrl: jest.fn().mockResolvedValue('https://private.example/attachment'),
      deletePrivateFile: jest.fn().mockResolvedValue(undefined),
      ...overrides,
    };
  }

  it('uploads into the ticket-owned private Support attachment prefix', async () => {
    const uploadPrivateFile = jest.fn().mockResolvedValue({
      key: 'support-attachments/ticket-1/uuid.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4,
    });
    const privateS3 = makePrivateS3({ uploadPrivateFile });
    const service = new SupportAttachmentStorageService(privateS3);

    await expect(service.upload(' ticket-1 ', Buffer.from([0x25, 0x50, 0x44, 0x46]))).resolves.toEqual({
      key: 'support-attachments/ticket-1/uuid.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4,
    });
    expect(uploadPrivateFile).toHaveBeenCalledWith(
      expect.objectContaining({
        folder: 'support-attachments/ticket-1',
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      }),
    );
  });

  it('presigns only clean attachments with attachment disposition', async () => {
    const getPresignedUrl = jest.fn().mockResolvedValue('https://private.example/attachment');
    const privateS3 = makePrivateS3({ getPresignedUrl });
    const service = new SupportAttachmentStorageService(privateS3);

    await expect(service.presign('support-attachments/ticket-1/uuid.pdf', AttachmentScanStatus.CLEAN)).resolves.toBe(
      'https://private.example/attachment',
    );
    expect(getPresignedUrl).toHaveBeenCalledWith('support-attachments/ticket-1/uuid.pdf', 900, {
      responseContentDisposition: 'attachment',
    });
  });

  it('rejects missing, pending, and quarantined attachment downloads', async () => {
    const privateS3 = makePrivateS3();
    const service = new SupportAttachmentStorageService(privateS3);

    await expect(service.presign('', AttachmentScanStatus.CLEAN)).rejects.toMatchObject({
      code: ErrorCode.RESOURCE_NOT_FOUND,
    });
    await expect(service.presign('key', AttachmentScanStatus.PENDING)).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    await expect(service.presign('key', AttachmentScanStatus.QUARANTINED)).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
  });
});
