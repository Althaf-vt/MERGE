import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';
import { SupportAgentWorkloadProps, SupportAgentWorkloadSnapshot } from '../interfaces/support-workload-pool.types';

export class SupportAgentWorkload {
  private readonly _props: SupportAgentWorkloadProps;

  private constructor(props: SupportAgentWorkloadProps) {
    this._props = { ...props };
  }

  public static create(adminId: string, now: Date = new Date()): SupportAgentWorkload {
    const normalizedAdminId = adminId.trim();
    if (!normalizedAdminId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ADMIN_ID_REQUIRED);
    }

    return new SupportAgentWorkload({
      adminId: normalizedAdminId,
      activeCount: 0,
      updatedAt: now,
    });
  }

  public static restore(snapshot: SupportAgentWorkloadSnapshot): SupportAgentWorkload {
    return new SupportAgentWorkload(snapshot);
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get adminId(): string {
    return this._props.adminId;
  }

  get activeCount(): number {
    return this._props.activeCount;
  }

  get updatedAt(): Date {
    return new Date(this._props.updatedAt);
  }

  public hasAvailableSlot(maxCapacity: number): boolean {
    return this._props.activeCount < maxCapacity;
  }

  public exceedsCapacity(maxCapacity: number): boolean {
    return this._props.activeCount > maxCapacity;
  }

  public reserveSlot(maxCapacity: number, allowOverride: boolean = false, now: Date = new Date()): void {
    if (!allowOverride && this._props.activeCount >= maxCapacity) {
      throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.WORKLOAD_CAPACITY_EXCEEDED);
    }

    this._props.activeCount += 1;
    this._props.updatedAt = now;
  }

  public releaseSlot(now: Date = new Date()): void {
    if (this._props.activeCount <= 0) {
      throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.WORKLOAD_COUNT_NEGATIVE);
    }

    this._props.activeCount -= 1;
    this._props.updatedAt = now;
  }

  public toJSON(): SupportAgentWorkloadSnapshot {
    return {
      ...this._props,
      updatedAt: new Date(this._props.updatedAt),
    };
  }
}
