import { ALLOWED_IMAGE_MIME_TYPES } from '../../../../../shared/domain/constants/file-validation.constant';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IPrivateS3StorageService } from '../../../../../shared/domain/interfaces/private-s3-storage.interface';
import { EnvConfig } from '../../../../../shared/infrastructure/config/env.config';
import { CHAT_CONFIG_DEFAULTS } from '../../../../../shared/infrastructure/constants/chat-config.constant';
import { ChatMediaStorageService } from '../chat-media-storage.service';

describe('ChatMediaStorageService', () => {
  const createDeps = () => {
    const uploadPrivateFileMock = jest.fn().mockResolvedValue({
      key: 'chat-media/conv-1/abc.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 2048,
    });
    const getPresignedUrlMock = jest.fn().mockResolvedValue('https://s3.example.com/presigned');
    const deletePrivateFileMock = jest.fn().mockResolvedValue(undefined);

    const privateS3: jest.Mocked<IPrivateS3StorageService> = {
      uploadPrivateFile: uploadPrivateFileMock,
      getPrivateFileBuffer: jest.fn(),
      getPresignedUrl: getPresignedUrlMock,
      deletePrivateFile: deletePrivateFileMock,
    };

    return {
      uploadPrivateFileMock,
      getPresignedUrlMock,
      deletePrivateFileMock,
      service: new ChatMediaStorageService(privateS3),
    };
  };

  it('uploads chat images to private S3 with ALLOWED_IMAGE_MIME_TYPES and size limit', async () => {
    const { service, uploadPrivateFileMock } = createDeps();
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

    const result = await service.uploadChatImage('conv-1', buffer);

    expect(uploadPrivateFileMock).toHaveBeenCalledWith({
      folder: `${CHAT_CONFIG_DEFAULTS.IMAGE_FOLDER_PREFIX}/conv-1`,
      buffer,
      allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
      maxSizeBytes: EnvConfig.chat.maxImageBytes,
    });
    expect(result).toEqual({
      key: 'chat-media/conv-1/abc.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 2048,
    });
  });

  it('rejects empty conversationId on upload and empty key on presign', async () => {
    const { service } = createDeps();

    await expect(service.uploadChatImage('   ', Buffer.from([1, 2, 3]))).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    await expect(service.presignChatImage('   ')).rejects.toMatchObject({
      code: ErrorCode.RESOURCE_NOT_FOUND,
    });
  });

  it('presigns with default or custom TTL and ignores empty key on delete', async () => {
    const { service, getPresignedUrlMock, deletePrivateFileMock } = createDeps();

    const url = await service.presignChatImage('chat-media/conv-1/abc.jpg', 60);
    expect(url).toBe('https://s3.example.com/presigned');
    expect(getPresignedUrlMock).toHaveBeenCalledWith('chat-media/conv-1/abc.jpg', 60);

    await service.deleteChatImage('   ');
    expect(deletePrivateFileMock).not.toHaveBeenCalled();

    await service.deleteChatImage('chat-media/conv-1/abc.jpg');
    expect(deletePrivateFileMock).toHaveBeenCalledWith('chat-media/conv-1/abc.jpg');
  });
});
