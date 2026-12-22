export interface JinaRerankResultItem {
  readonly index: number;
  readonly relevance_score: number;
}

export interface JinaRerankResponse {
  readonly results: readonly JinaRerankResultItem[];
}
