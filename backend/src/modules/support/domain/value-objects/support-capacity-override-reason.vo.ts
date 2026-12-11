import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';

export class SupportCapacityOverrideReasonVO {
  private constructor(public readonly value: string) {}

  public static forAssignment(reason: unknown, requiresReason: boolean): SupportCapacityOverrideReasonVO | null {
    const normalized = typeof reason === 'string' ? reason.trim() : '';
    if (normalized) return new SupportCapacityOverrideReasonVO(normalized);
    if (requiresReason) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.CAPACITY_OVERRIDE_REASON_REQUIRED);
    }
    return null;
  }
}
