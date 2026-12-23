export interface RerankResultItem {
  readonly index: number;
  readonly relevance_score: number;
}

export interface RerankApiResponse {
  readonly data: readonly RerankResultItem[];
}
