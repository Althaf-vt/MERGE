import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KnowledgeAccessGroupRule } from '../interfaces/knowledge-chat.types';

export const KNOWLEDGE_MEMBER_ACCESS_GROUP = 'member-general';

export const KNOWLEDGE_ADMIN_ACCESS_GROUPS: readonly KnowledgeAccessGroupRule[] = [
  {
    groupId: 'admin-general',
    audience: 'admin',
    requiredPermissions: [],
  },
  {
    groupId: 'reports-view',
    audience: 'admin',
    requiredPermissions: [AdminPermission.REPORTS_VIEW],
  },
  {
    groupId: 'report-operators',
    audience: 'admin',
    requiredPermissions: [AdminPermission.REPORTS_VIEW, AdminPermission.REPORTS_MANAGE],
  },
  {
    groupId: 'support-triage',
    audience: 'admin',
    requiredPermissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_TRIAGE],
  },
  {
    groupId: 'moderation-ops',
    audience: 'admin',
    requiredPermissions: [AdminPermission.MODERATION_VIEW, AdminPermission.MODERATION_MANAGE],
  },
  {
    groupId: 'kyc-escalation',
    audience: 'admin',
    requiredPermissions: [AdminPermission.KYC_VIEW, AdminPermission.KYC_APPROVE],
  },
] as const;
