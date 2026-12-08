import { SupportRoutingPoolKey } from '../enums/support.enums';

export interface SupportAgentWorkloadProps {
  id?: string;
  adminId: string;
  activeCount: number;
  updatedAt: Date;
}

export interface SupportAgentWorkloadSnapshot {
  id?: string;
  adminId: string;
  activeCount: number;
  updatedAt: Date;
}

export interface SupportRotationPoolProps {
  id?: string;
  poolKey: SupportRoutingPoolKey;
  lastAssignedAdminId: string | null;
  updatedAt: Date;
}

export interface SupportRotationPoolSnapshot {
  id?: string;
  poolKey: SupportRoutingPoolKey;
  lastAssignedAdminId: string | null;
  updatedAt: Date;
}
