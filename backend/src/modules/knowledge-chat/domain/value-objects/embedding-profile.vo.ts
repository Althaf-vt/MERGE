import { EmbeddingProfile } from '../interfaces/embedding-profile.types';

export class EmbeddingProfileVo {
  private constructor(private readonly props: EmbeddingProfile) {}

  static create(props: EmbeddingProfile): EmbeddingProfileVo {
    return new EmbeddingProfileVo(props);
  }

  get value(): EmbeddingProfile {
    return this.props;
  }

  isCompatibleWith(other: EmbeddingProfileVo): boolean {
    const a = this.props;
    const b = other.props;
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
