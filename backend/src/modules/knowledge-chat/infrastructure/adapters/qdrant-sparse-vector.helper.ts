import { KNOWLEDGE_LANGCHAIN_CONSTANTS } from '../constants/knowledge-langchain-adapters.constant';
import { QdrantSparseVector } from './interfaces/qdrant-sparse-vector.interface';

function hashToken(token: string): number {
  let hash = 0;
  for (let i = 0; i < token.length; i += 1) {
    hash =
      (hash * KNOWLEDGE_LANGCHAIN_CONSTANTS.SPARSE_HASH_PRIME + token.charCodeAt(i)) %
      KNOWLEDGE_LANGCHAIN_CONSTANTS.SPARSE_HASH_MOD;
  }
  return Math.abs(hash);
}

export function buildSparseTextVector(text: string): QdrantSparseVector {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= KNOWLEDGE_LANGCHAIN_CONSTANTS.SPARSE_MIN_TOKEN_LEN);

  const termCounts = new Map<number, number>();
  for (const token of tokens) {
    const idx = hashToken(token);
    termCounts.set(idx, (termCounts.get(idx) ?? 0) + 1);
  }

  const indices: number[] = [];
  const values: number[] = [];
  for (const [idx, count] of termCounts.entries()) {
    indices.push(idx);
    values.push(count);
  }

  return { indices, values };
}
