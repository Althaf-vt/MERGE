import { TicketAssignmentMethod, TicketAssignmentStatus } from '../enums/support.enums';

export interface TicketAssignmentProps {
  status: TicketAssignmentStatus;
  assignedTo: string | null;
  assignedAt: Date | null;
  assignmentMethod: TicketAssignmentMethod | null;
  assignedBy: string | null;
  capacityOverridden: boolean;
}

export interface TicketAssignmentSnapshot {
  status: TicketAssignmentStatus;
  assignedTo: string | null;
  assignedAt: Date | null;
  assignmentMethod: TicketAssignmentMethod | null;
  assignedBy: string | null;
  capacityOverridden: boolean;
}

export interface AssignManualParams {
  assigneeId: string;
  assignedBy: string;
  capacityOverridden: boolean;
  reason?: string | null;
  assignedAt?: Date;
}
