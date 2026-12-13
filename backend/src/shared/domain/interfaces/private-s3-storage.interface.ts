export const PRIVATE_S3_STORAGE_SERVICE = 'PRIVATE_S3_STORAGE_SERVICE';

export interface PrivateFileUploadInput {
  readonly folder: string;
  readonly buffer: Buffer;
  readonly allowedMimeTypes?: readonly string[];
  readonly maxSizeBytes?: number;
}

export interface PrivateFileUploadResult {
  readonly key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface PresignedUrlOptions {
  readonly responseContentDisposition?: string;
}

export interface IPrivateS3StorageService {
  uploadPrivateFile(input: PrivateFileUploadInput): Promise<PrivateFileUploadResult>;
  getPrivateFileBuffer(key: string): Promise<Buffer>;
  getPresignedUrl(key: string, expiresInSeconds?: number, options?: PresignedUrlOptions): Promise<string>;
  deletePrivateFile(key: string): Promise<void>;
}
