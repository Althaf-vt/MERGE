import { Inject, Injectable, Logger, OnApplicationBootstrap, Optional } from '@nestjs/common';
import { IPasswordHasher, PASSWORD_HASHER } from '../../../../shared/domain/interfaces/password-hasher.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminStatus } from '../../domain/enums/admin.enums';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { AdminAggregate } from '../../domain/entities/admin.entity';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';

@Injectable()
export class AdminSeederService implements OnApplicationBootstrap {
  private readonly _logger = new Logger(AdminSeederService.name);

  constructor(
    @Inject(ADMIN_REPOSITORY) private readonly _adminRepository: IAdminRepository,
    @Inject(PASSWORD_HASHER) private readonly _passwordHasher: IPasswordHasher,
    @Optional() @Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService?: IAdminSessionService,
  ) {}

  async onApplicationBootstrap() {
    try {
      // Check if any SUPER_ADMIN already exists
      const superAdminExists = await this._adminRepository.existsByRole(AdminRole.SUPER_ADMIN);

      if (superAdminExists) {
        await this._syncSuperAdminPermissions();
        return;
      }

      // Retrieve required bootstrap credentials from environment configuration
      const rootEmail = EnvConfig.admin.seederEmail;
      const rootPassword = EnvConfig.admin.seederPassword;
      const rootName = EnvConfig.admin.seederName;

      if (!rootEmail || !rootPassword) {
        this._logger.warn(
          'INIT_SUPER_ADMIN_EMAIL or INIT_SUPER_ADMIN_PASSWORD not set in environment. Skipping Super Admin seeding.',
        );
        return;
      }

      const passwordHash = await this._passwordHasher.hash(rootPassword);
      const emailVo = new EmailVO(rootEmail);

      const superAdmin = new AdminAggregate({
        email: emailVo,
        passwordHash,
        fullName: rootName,
        role: AdminRole.SUPER_ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: Object.values(AdminPermission), // Grands all enumerated capabilities
      });

      await this._adminRepository.create(superAdmin);
      this._logger.log(`Initialized primary Super Admin account: ${rootEmail}`);
    } catch (error: unknown) {
      const { message, stack } = normalizeError(error);
      this._logger.error(`Failed to seed Super Admin account on bootstrap: ${message}`, stack);
    }
  }

  private async _syncSuperAdminPermissions(): Promise<void> {
    const allPermissions = Object.values(AdminPermission);
    const { data: superAdmins } = await this._adminRepository.findAllPaginated({
      role: AdminRole.SUPER_ADMIN,
      limit: 100,
    });

    let syncedCount = 0;
    for (const superAdmin of superAdmins) {
      const currentSet = new Set(superAdmin.permissions);
      const hasMissing = allPermissions.some((perm) => !currentSet.has(perm));
      if (!hasMissing) continue;

      superAdmin.assignPermissions(allPermissions);
      await this._adminRepository.update(superAdmin);
      if (superAdmin.id) {
        await this._sessionService?.invalidateRbacSnapshot(superAdmin.id);
      }
      syncedCount += 1;
    }

    if (syncedCount > 0) {
      this._logger.log(`Synchronized missing permissions for ${syncedCount} Super Admin account(s).`);
    } else {
      this._logger.log('Super Admin already exists with all permissions. Bypassing seeder');
    }
  }
}
