export interface EmbeddingProfile {
  readonly profileId: string;
  readonly provider: string;
  readonly modelRevision: string;
  readonly dimension: number;
  readonly documentTaskType: string;
  readonly queryTaskType: string;
  readonly preprocessing: string;
  readonly normalizeVector: boolean;
}
