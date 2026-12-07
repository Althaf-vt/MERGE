export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
] as const;

export const DEFAULT_MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export interface MagicBytePrefixSignature {
  readonly mimeType: string;
  readonly bytes: readonly number[];
}

export const MAGIC_BYTE_PREFIX_SIGNATURES: readonly MagicBytePrefixSignature[] =
  [
    { mimeType: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
    {
      mimeType: 'image/png',
      bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    },
    { mimeType: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
    { mimeType: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
  ];

export const WEBP_MIME_TYPE = 'image/webp';
export const WEBP_RIFF_HEADER: readonly number[] = [0x52, 0x49, 0x46, 0x46];
export const WEBP_FORMAT_HEADER: readonly number[] = [0x57, 0x45, 0x42, 0x50];
export const WEBP_FORMAT_OFFSET = 8;
export const WEBP_MIN_BYTES = 12;

export const MIME_TO_EXTENSION: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};
