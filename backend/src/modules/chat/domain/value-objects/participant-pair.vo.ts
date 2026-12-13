import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../constants/chat-error-messages.constant';
import { ParticipantPairProps } from '../interfaces/chat-conversation.types';

export class ParticipantPairVO {
  private readonly _participantIds: [string, string];
  private readonly _participantKey: string;

  private constructor(firstId: string, secondId: string) {
    this._participantIds = [firstId, secondId];
    this._participantKey = `${firstId}:${secondId}`;
  }

  public static create(props: ParticipantPairProps): ParticipantPairVO {
    const first = props.userAId?.trim();
    const second = props.userBId?.trim();

    if (!first || !second) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.PARTICIPANTS_REQUIRED);
    }

    if (first === second) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.SELF_CONVERSATION_FORBIDDEN);
    }

    const sorted: [string, string] = first < second ? [first, second] : [second, first];
    return new ParticipantPairVO(sorted[0], sorted[1]);
  }

  get participantIds(): [string, string] {
    return [this._participantIds[0], this._participantIds[1]];
  }

  get participantKey(): string {
    return this._participantKey;
  }

  public contains(userId: string): boolean {
    const normalized = userId.trim();
    return this._participantIds[0] === normalized || this._participantIds[1] === normalized;
  }

  public getPartnerId(userId: string): string {
    const normalized = userId.trim();
    if (!this.contains(normalized)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }
    return this._participantIds[0] === normalized ? this._participantIds[1] : this._participantIds[0];
  }

  public equals(other: ParticipantPairVO): boolean {
    return this._participantKey === other._participantKey;
  }
}
