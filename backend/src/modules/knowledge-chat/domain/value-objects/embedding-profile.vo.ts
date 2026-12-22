import { EmbeddingProfile } from '../interfaces/embedding-profile.types';

export class EmbeddingProfileVo {
  private constructor(private readonly _props: EmbeddingProfile) {}

  static create(props: EmbeddingProfile): EmbeddingProfileVo {
    return new EmbeddingProfileVo(props);
  }

  get value(): EmbeddingProfile {
    return this._props;
  }

  isCompatibleWith(other: EmbeddingProfileVo): boolean {
    const a = this._props;
    const b = other._props;
    return (
      a.profileId === b.profileId &&
      a.provider === b.provider &&
      a.modelRevision === b.modelRevision &&
      a.dimension === b.dimension &&
      a.documentTaskType === b.documentTaskType &&
      a.queryTaskType === b.queryTaskType &&
      a.preprocessing === b.preprocessing &&
      a.normalizeVector === b.normalizeVector
    );
  }
}
