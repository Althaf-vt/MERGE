export interface IMlWorkerErrorResponse {
  detail?: string;
}

export interface IMlEmbeddingApiResponse {
  confidence: number;
  faceEmbedding: number[];
}

export interface IMlProfileEmbeddingApiResponse {
  confidence?: number;
  faceEmbedding?: number[];
}

export interface IMlLivenessApiResponse {
  livenessScore: number;
  passed: boolean;
}
