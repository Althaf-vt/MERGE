import {
    MAGIC_BYTE_PREFIX_SIGNATURES,
    WEBP_FORMAT_HEADER,
    WEBP_MIN_BYTES,
    WEBP_RIFF_HEADER,
} from '../constants/file-validation.constant';

export interface MagicByteValidationResult {
    readonly valid: boolean;
    readonly detectedMimeType: string | null;
}

function matchesBytesAtOffset(
    buffer: Buffer,
    offset: number,
    expectedBytes: readonly number[],
): boolean {
    if (buffer.length < offset + expectedBytes.length) {
        return false;
    }

    for (let i = 0; i < expectedBytes.length; i += 1) {
        if (buffer[offset + i] !== expectedBytes[i]) {
            return false;
        }
    }

    return true;
}

function isWebpBuffer(buffer: Buffer): boolean {
    return (
        buffer.length >= WEBP_MIN_BYTES &&
        matchesBytesAtOffset(buffer, 0, WEBP_RIFF_HEADER) &&
        matchesBytesAtOffset(buffer, 8, WEBP_FORMAT_HEADER)
    );
}

// Detects a supported MIME type from binary magic bytes rather than trusting
// client-supplied file extensions or Content-Type headers.
export function detectMimeTypeFromMagicBytes(buffer: Buffer): string | null {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return null;
    }

    if (isWebpBuffer(buffer)) {
        return 'image/webp';
    }

    for (const signature of MAGIC_BYTE_PREFIX_SIGNATURES) {
        if (matchesBytesAtOffset(buffer, 0, signature.bytes)) {
            return signature.mimeType;
        }
    }

    return null;
}

// Validates that a file buffer matches one of the allowed MIME types via its
// binary magic-byte header.
export function validateFileMagicBytes(
    buffer: Buffer,
    allowedMimeTypes: readonly string[],
): MagicByteValidationResult {
    const detectedMimeType = detectMimeTypeFromMagicBytes(buffer);
    const valid =
        detectedMimeType !== null && allowedMimeTypes.includes(detectedMimeType);

    return { valid, detectedMimeType };
}
