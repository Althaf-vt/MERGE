import { createHash } from 'crypto';

export function buildDeterministicChunkId(
  documentId: string,
  revision: number,
  buildId: string,
  ordinal: number,
): string {
  return `${documentId}:r${revision}:b${buildId}:c${ordinal}`;
}

export function toDeterministicPointUuid(chunkId: string): string {
  const hex = createHash('sha256').update(chunkId).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
