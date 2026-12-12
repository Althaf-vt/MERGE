import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { SUPPORT_POOL_REQUIRED_PERMISSIONS } from '../constants/support.constants';
import { SupportRoutingPoolKey } from '../enums/support.enums';

export class SupportRoutingPoolPermissionsPolicy {
  public static requiredForPool(poolKey: SupportRoutingPoolKey): readonly AdminPermission[] {
    switch (poolKey) {
      case SupportRoutingPoolKey.ACCOUNT:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.ACCOUNT;
      case SupportRoutingPoolKey.KYC:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.KYC;
      case SupportRoutingPoolKey.BILLING:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.BILLING;
      case SupportRoutingPoolKey.SCENE_PARTNER:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.SCENE_PARTNER;
      case SupportRoutingPoolKey.LUMEN:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.LUMEN;
      case SupportRoutingPoolKey.SAFETY:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.SAFETY;
      case SupportRoutingPoolKey.GENERAL:
        return SUPPORT_POOL_REQUIRED_PERMISSIONS.GENERAL;
    }
  }
}
