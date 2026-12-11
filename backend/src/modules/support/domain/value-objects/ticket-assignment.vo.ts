import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';
import { TicketAssignmentMethod, TicketAssignmentStatus } from '../enums/support.enums';
import {
  AssignManualParams,
  TicketAssignmentProps,
  TicketAssignmentSnapshot,
} from '../interfaces/ticket-assignment.types';
import { SupportCapacityOverrideReasonVO } from './support-capacity-override-reason.vo';

export class TicketAssignmentVO {
  private readonly _status: TicketAssignmentStatus;
  private readonly _assignedTo: string | null;
  private readonly _assignedAt: Date | null;
  private readonly _assignmentMethod: TicketAssignmentMethod | null;
  private readonly _assignedBy: string | null;
  private readonly _capacityOverridden: boolean;

  private constructor(props: TicketAssignmentProps) {
    this._status = props.status;
    this._assignedTo = props.assignedTo;
    this._assignedAt = props.assignedAt ? new Date(props.assignedAt) : null;
    this._assignmentMethod = props.assignmentMethod;
    this._assignedBy = props.assignedBy;
    this._capacityOverridden = props.capacityOverridden;
  }

  public static unassigned(): TicketAssignmentVO {
    return new TicketAssignmentVO({
      status: TicketAssignmentStatus.UNASSIGNED,
      assignedTo: null,
      assignedAt: null,
      assignmentMethod: null,
      assignedBy: null,
      capacityOverridden: false,
    });
  }

  public static fromSnapshot(snapshot: TicketAssignmentSnapshot): TicketAssignmentVO {
    return new TicketAssignmentVO({
      status: snapshot.status,
      assignedTo: snapshot.assignedTo,
      assignedAt: snapshot.assignedAt,
      assignmentMethod: snapshot.assignmentMethod,
      assignedBy: snapshot.assignedBy,
      capacityOverridden: snapshot.capacityOverridden,
    });
  }

  get status(): TicketAssignmentStatus {
    return this._status;
  }

  get assignedTo(): string | null {
    return this._assignedTo;
  }

  get assignedAt(): Date | null {
    return this._assignedAt ? new Date(this._assignedAt) : null;
  }

  get assignmentMethod(): TicketAssignmentMethod | null {
    return this._assignmentMethod;
  }

  get assignedBy(): string | null {
    return this._assignedBy;
  }

  get capacityOverridden(): boolean {
    return this._capacityOverridden;
  }

  public isAssigned(): boolean {
    return this._status === TicketAssignmentStatus.ASSIGNED && Boolean(this._assignedTo);
  }

  public isAssignedTo(adminId: string): boolean {
    return this.isAssigned() && this._assignedTo === adminId;
  }

  public assignRoundRobin(assigneeId: string, assignedAt: Date = new Date()): TicketAssignmentVO {
    if (this._status === TicketAssignmentStatus.ASSIGNED) {
      throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_ALREADY_ASSIGNED);
    }

    const normalizedAssigneeId = assigneeId.trim();
    if (!normalizedAssigneeId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ASSIGNEE_ID_REQUIRED);
    }

    return new TicketAssignmentVO({
      status: TicketAssignmentStatus.ASSIGNED,
      assignedTo: normalizedAssigneeId,
      assignedAt,
      assignmentMethod: TicketAssignmentMethod.ROUND_ROBIN,
      assignedBy: null,
      capacityOverridden: false,
    });
  }

  public assignManual(params: AssignManualParams): TicketAssignmentVO {
    const normalizedAssigneeId = params.assigneeId.trim();
    if (!normalizedAssigneeId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ASSIGNEE_ID_REQUIRED);
    }

    const normalizedAssignerId = params.assignedBy.trim();
    if (!normalizedAssignerId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ASSIGNER_ID_REQUIRED);
    }
    SupportCapacityOverrideReasonVO.forAssignment(params.reason, params.capacityOverridden);

    return new TicketAssignmentVO({
      status: TicketAssignmentStatus.ASSIGNED,
      assignedTo: normalizedAssigneeId,
      assignedAt: params.assignedAt ?? new Date(),
      assignmentMethod: TicketAssignmentMethod.MANUAL,
      assignedBy: normalizedAssignerId,
      capacityOverridden: params.capacityOverridden,
    });
  }

  public release(): TicketAssignmentVO {
    if (this._status === TicketAssignmentStatus.UNASSIGNED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TICKET_NOT_ASSIGNED);
    }

    return TicketAssignmentVO.unassigned();
  }

  public equals(other: TicketAssignmentVO): boolean {
    return (
      this._status === other._status &&
      this._assignedTo === other._assignedTo &&
      this._assignmentMethod === other._assignmentMethod &&
      this._assignedBy === other._assignedBy &&
      this._capacityOverridden === other._capacityOverridden
    );
  }

  public toJSON(): TicketAssignmentSnapshot {
    return {
      status: this._status,
      assignedTo: this._assignedTo,
      assignedAt: this._assignedAt ? new Date(this._assignedAt) : null,
      assignmentMethod: this._assignmentMethod,
      assignedBy: this._assignedBy,
      capacityOverridden: this._capacityOverridden,
    };
  }
}
