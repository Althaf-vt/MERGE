export const AdminRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
} as const;

export type AdminRole = (typeof AdminRole)[keyof typeof AdminRole];

export const AdminPermission = {
  KYC_VIEW: 'kyc:view',
  KYC_APPROVE: 'kyc:approve',
  KYC_REJECT: 'kyc:reject',

  USERS_VIEW: 'users:view',
  USERS_SUSPEND: 'users:suspend',
  USERS_BAN: 'users:ban',
  USERS_FORCE_LOGOUT: 'users:force_logout',

  ADMINS_VIEW: 'admins:view',
  ADMINS_INVITE: 'admins:invite',
  ADMINS_SUSPEND: 'admins:suspend',
  ADMINS_ASSIGN_PERMISSIONS: 'admins:assign_permissions',
  ADMINS_FORCE_LOGOUT: 'admins:force_logout',

  SCENE_PARTNER_MANAGE: 'scene_partner:manage',
  LUMEN_MANAGE: 'lumen:manage',

  AUDIT_LOGS_VIEW: 'audit_logs:view',

  SETTINGS_VIEW: 'settings:view',
  SETTINGS_EDIT: 'settings:edit',
  BILLING_VIEW: 'billing:view',
  BILLING_EDIT: 'billing:edit',

  SUPPORT_VIEW: 'support:view',
  SUPPORT_MANAGE: 'support:manage',
  SUPPORT_ASSIGN: 'support:assign',
  SUPPORT_TRIAGE: 'support:triage',
  SUPPORT_SAFETY_REVIEW: 'support:safety_review',
  SUPPORT_OVERRIDE: 'support:override',

  REPORTS_VIEW: 'reports:view',
  REPORTS_MANAGE: 'reports:manage',

  MODERATION_VIEW: 'moderation:view',
  MODERATION_MANAGE: 'moderation:manage',

  KNOWLEDGE_MANAGE: 'knowledge:manage',
} as const;

export type AdminPermission = (typeof AdminPermission)[keyof typeof AdminPermission];
