export interface AdminUserActivityModerationDto {
  id: string;
  adminId: string;
  action: string;
  reason: string;
  durationContext: string | null;
  createdAt: Date;
}

export interface AdminUserActivityAuditDto {
  id: string;
  adminId: string;
  adminName: string | null;
  action: string;
  details: Record<string, unknown> | null;
  createdAt: Date;
}

export interface AdminUserActivityKycTaskDto {
  id: string;
  documentType: string;
  issuingCountry: string;
  taskStatus: string;
  reviewDecision: string | null;
  rejectionReason: string | null;
  resubmissionReasons: string[];
  createdAt: Date;
  resolvedAt: Date | null;
}

export interface AdminUserActivityPhotoTaskDto {
  id: string;
  photoId: string;
  taskStatus: string;
  rejectionReason: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
}

export interface AdminUserActivitySnapshotDto {
  moderationLogs: AdminUserActivityModerationDto[];
  adminAuditLogs: AdminUserActivityAuditDto[];
  kycTasks: AdminUserActivityKycTaskDto[];
  photoTasks: AdminUserActivityPhotoTaskDto[];
}

export const ADMIN_USER_ACTIVITY_FACADE = Symbol('ADMIN_USER_ACTIVITY_FACADE');

// Strict Facade Contract: No Domain Entities leak through this interface.
export interface IAdminUserActivityFacade {
  getUserActivityHistory(userId: string, limit?: number): Promise<AdminUserActivitySnapshotDto>;
}
