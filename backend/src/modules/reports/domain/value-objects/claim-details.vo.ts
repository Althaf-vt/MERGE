import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { REPORT_ERROR_MESSAGES } from '../constants/report-error-messages.constant';
import { ReportClaimStatus } from '../enums/report.enums';
import { ReportClaimDetailsSnapshot } from '../interfaces/report.types';

export class ClaimDetailsVO {
  private readonly _status: ReportClaimStatus;
  private readonly _claimedByAdminId: string | null;
  private readonly _claimedAt: Date | null;
  private readonly _claimExpiresAt: Date | null;

  private constructor(
    status: ReportClaimStatus,
    claimedByAdminId: string | null,
    claimedAt: Date | null,
    claimExpiresAt: Date | null,
  ) {
    this._status = status;
    this._claimedByAdminId = claimedByAdminId;
    this._claimedAt = claimedAt;
    this._claimExpiresAt = claimExpiresAt;
  }

  public static unclaimed(): ClaimDetailsVO {
    return new ClaimDetailsVO(ReportClaimStatus.UNCLAIMED, null, null, null);
  }

  public static fromSnapshot(snapshot: ReportClaimDetailsSnapshot): ClaimDetailsVO {
    return new ClaimDetailsVO(
      snapshot.status,
      snapshot.claimedByAdminId,
      snapshot.claimedAt ? new Date(snapshot.claimedAt.getTime()) : null,
      snapshot.claimExpiresAt ? new Date(snapshot.claimExpiresAt.getTime()) : null,
    );
  }

  public get status(): ReportClaimStatus {
    return this._status;
  }

  public get claimedByAdminId(): string | null {
    return this._claimedByAdminId;
  }

  public get claimedAt(): Date | null {
    return this._claimedAt ? new Date(this._claimedAt.getTime()) : null;
  }

  public get claimExpiresAt(): Date | null {
    return this._claimExpiresAt ? new Date(this._claimExpiresAt.getTime()) : null;
  }

  public claim(adminId: string, now: Date = new Date(), claimExpiresAt: Date | null = null): ClaimDetailsVO {
    const trimmedAdminId = adminId.trim();
    if (!trimmedAdminId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CLAIM_ADMIN_ID_REQUIRED);
    }

    if (this._status === ReportClaimStatus.RESOLVED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    if (this._status === ReportClaimStatus.CLAIMED) {
      throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.REPORT_ALREADY_CLAIMED);
    }

    return new ClaimDetailsVO(
      ReportClaimStatus.CLAIMED,
      trimmedAdminId,
      new Date(now.getTime()),
      claimExpiresAt ? new Date(claimExpiresAt.getTime()) : null,
    );
  }

  public release(adminId: string, isSuperAdmin: boolean): ClaimDetailsVO {
    if (this._status === ReportClaimStatus.RESOLVED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    if (this._status !== ReportClaimStatus.CLAIMED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORT_NOT_CLAIMED);
    }

    if (!isSuperAdmin && this._claimedByAdminId !== adminId.trim()) {
      throw new DomainException(ErrorCode.FORBIDDEN, REPORT_ERROR_MESSAGES.CLAIM_RELEASE_FORBIDDEN);
    }

    return ClaimDetailsVO.unclaimed();
  }

  public takeover(
    superAdminId: string,
    isSuperAdmin: boolean,
    now: Date = new Date(),
    claimExpiresAt: Date | null = null,
  ): ClaimDetailsVO {
    if (!isSuperAdmin) {
      throw new DomainException(ErrorCode.FORBIDDEN, REPORT_ERROR_MESSAGES.TAKEOVER_SUPER_ADMIN_ONLY);
    }

    const trimmedAdminId = superAdminId.trim();
    if (!trimmedAdminId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CLAIM_ADMIN_ID_REQUIRED);
    }

    if (this._status === ReportClaimStatus.RESOLVED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    return new ClaimDetailsVO(
      ReportClaimStatus.CLAIMED,
      trimmedAdminId,
      new Date(now.getTime()),
      claimExpiresAt ? new Date(claimExpiresAt.getTime()) : null,
    );
  }

  public resolve(): ClaimDetailsVO {
    return new ClaimDetailsVO(ReportClaimStatus.RESOLVED, this._claimedByAdminId, this._claimedAt, null);
  }

  public validateCanResolve(adminId: string): void {
    if (this._status === ReportClaimStatus.RESOLVED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    if (this._status !== ReportClaimStatus.CLAIMED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORT_NOT_CLAIMED);
    }

    if (this._claimedByAdminId !== adminId.trim()) {
      throw new DomainException(ErrorCode.FORBIDDEN, REPORT_ERROR_MESSAGES.REPORT_ALREADY_CLAIMED);
    }
  }

  public equals(other: ClaimDetailsVO): boolean {
    return (
      this._status === other._status &&
      this._claimedByAdminId === other._claimedByAdminId &&
      this._claimedAt?.getTime() === other._claimedAt?.getTime() &&
      this._claimExpiresAt?.getTime() === other._claimExpiresAt?.getTime()
    );
  }

  public toJSON(): ReportClaimDetailsSnapshot {
    return {
      status: this._status,
      claimedByAdminId: this._claimedByAdminId,
      claimedAt: this.claimedAt,
      claimExpiresAt: this.claimExpiresAt,
    };
  }
}
