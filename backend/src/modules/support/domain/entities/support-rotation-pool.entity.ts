import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';
import { SupportRoutingPoolKey } from '../enums/support.enums';
import { SupportRotationPoolProps, SupportRotationPoolSnapshot } from '../interfaces/support-workload-pool.types';
import { SupportRoutingPoolPermissionsPolicy } from '../policies/support-routing-pool-permissions.policy';

export class SupportRotationPool {
  private readonly _props: SupportRotationPoolProps;

  private constructor(props: SupportRotationPoolProps) {
    this._props = { ...props };
  }

  public static create(poolKey: SupportRoutingPoolKey, now: Date = new Date()): SupportRotationPool {
    if (!poolKey) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.POOL_KEY_REQUIRED);
    }

    return new SupportRotationPool({
      poolKey,
      lastAssignedAdminId: null,
      updatedAt: now,
    });
  }

  public static restore(snapshot: SupportRotationPoolSnapshot): SupportRotationPool {
    return new SupportRotationPool(snapshot);
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get poolKey(): SupportRoutingPoolKey {
    return this._props.poolKey;
  }

  get lastAssignedAdminId(): string | null {
    return this._props.lastAssignedAdminId;
  }

  get updatedAt(): Date {
    return new Date(this._props.updatedAt);
  }

  get requiredPermissions(): readonly AdminPermission[] {
    return SupportRoutingPoolPermissionsPolicy.requiredForPool(this._props.poolKey);
  }

  public orderCandidatesAfterCursor(candidateAdminIds: readonly string[]): string[] {
    const sorted = Array.from(new Set(candidateAdminIds)).sort();
    const cursor = this._props.lastAssignedAdminId;
    if (!cursor) {
      return sorted;
    }

    const nextIndex = sorted.findIndex((adminId) => adminId > cursor);
    if (nextIndex <= 0) {
      return sorted;
    }

    return [...sorted.slice(nextIndex), ...sorted.slice(0, nextIndex)];
  }

  public advanceCursor(adminId: string, now: Date = new Date()): void {
    const normalizedAdminId = adminId.trim();
    if (!normalizedAdminId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ADMIN_ID_REQUIRED);
    }

    this._props.lastAssignedAdminId = normalizedAdminId;
    this._props.updatedAt = now;
  }

  public toJSON(): SupportRotationPoolSnapshot {
    return {
      ...this._props,
      updatedAt: new Date(this._props.updatedAt),
    };
  }
}
