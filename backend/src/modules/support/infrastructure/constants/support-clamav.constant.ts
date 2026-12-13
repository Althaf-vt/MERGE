export const SUPPORT_CLAMAV_PROTOCOL = {
  CHUNK_SIZE_BYTES: 64 * 1024,
  ZINSTREAM_HEADER: Buffer.from('zINSTREAM\0', 'ascii'),
  STREAM_TERMINATOR: Buffer.alloc(4, 0),
} as const;
