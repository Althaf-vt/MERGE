import { IBaseRepository } from '../../../../shared/domain/interfaces/base-repository.interface';
import { AdminAggregate } from '../entities/admin.entity';
import { AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminStatus } from '../enums/admin.enums';

export const ADMIN_REPOSITORY = 'ADMIN_REPOSITORY';

export interface GetAdminsFilters {
  page?: number;
  limit?: number;
  role?: AdminRole;
  status?: AdminStatus;
  search?: string;
  excludeAdminId?: string;
}

export interface PaginatedAdminsResult {
  data: AdminAggregate[];
  total: number;
  page: number;
  limit: number;
}

export interface IActiveAdminReader {
  findActiveAdmins(): Promise<AdminAggregate[]>;
}

export interface IAdminRepository extends IBaseRepository<AdminAggregate>, IActiveAdminReader {
  findByEmail(email: string): Promise<AdminAggregate | null>;
  existsByRole(role: AdminRole): Promise<boolean>;
  findAllPaginated(filters: GetAdminsFilters): Promise<PaginatedAdminsResult>;
  findAvailableSupportAdmins(): Promise<AdminAggregate[]>;
  saveSupportAvailabilityChange(admin: AdminAggregate): Promise<AdminAggregate | null>;
  findByIds(ids: string[]): Promise<AdminAggregate[]>;
  delete(id: string): Promise<void>;
}
