export function buildDeterministicChunkId(
  documentId: string,
  revision: number,
  buildId: string,
  ordinal: number,
): string {
  return `${documentId}:r${revision}:b${buildId}:c${ordinal}`;
}
