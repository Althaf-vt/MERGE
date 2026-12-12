import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../../../shared/infrastructure/persistence/base-mongo.repository';
import { AdminAggregate } from '../../domain/entities/admin.entity';
import { Admin, AdminDocument } from './admin.schema';
import {
  GetAdminsFilters,
  IAdminRepository,
  PaginatedAdminsResult,
} from '../../domain/interfaces/admin-repository.interface';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { AdminPersistenceMapper } from './mappers/admin-persistence.mapper';
import { AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminStatus } from '../../domain/enums/admin.enums';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AdminRepository extends BaseRepository<AdminAggregate, AdminDocument> implements IAdminRepository {
  constructor(@InjectModel(Admin.name) model: Model<AdminDocument>, eventEmitter: EventEmitter2) {
    super(model, eventEmitter);
  }

  protected toDomain(document: AdminDocument): AdminAggregate {
    return AdminPersistenceMapper.toDomain(document);
  }

  protected toPersistence(entity: AdminAggregate): Record<string, unknown> {
    return AdminPersistenceMapper.toPersistence(entity);
  }

  async findByEmail(email: string): Promise<AdminAggregate | null> {
    const document = await this._model.findOne({ email }).exec();
    if (!document) return null;
    return AdminPersistenceMapper.toDomain(document);
  }

  async existsByRole(role: AdminRole): Promise<boolean> {
    const count = await this._model.countDocuments({ role }).exec();
    return count > 0;
  }

  async findAllPaginated(filters: GetAdminsFilters): Promise<PaginatedAdminsResult> {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {};

    if (filters.excludeAdminId) {
      query._id = { $ne: filters.excludeAdminId };
    }
    if (filters.role) query.role = filters.role;
    if (filters.status) query.status = filters.status;
    if (filters.search) {
      query.$or = [
        { email: { $regex: filters.search, $options: 'i' } },
        { fullName: { $regex: filters.search, $options: 'i' } },
      ];
    }

    const [documents, total] = await Promise.all([
      this._model.find(query).skip(skip).limit(limit).exec(),
      this._model.countDocuments(query).exec(),
    ]);

    return {
      data: AdminPersistenceMapper.toDomainList(documents),
      total,
      page,
      limit,
    };
  }

  async findAvailableSupportAdmins(): Promise<AdminAggregate[]> {
    const documents = await this._model
      .find({
        status: AdminStatus.ACTIVE,
        isAvailableForSupport: true,
      })
      .exec();
    return AdminPersistenceMapper.toDomainList(documents);
  }

  async saveSupportAvailabilityChange(admin: AdminAggregate): Promise<AdminAggregate | null> {
    const { id, status, role, permissions, isAvailableForSupport } = admin;
    if (!id) return null;
    const updated = await this._model
      .findOneAndUpdate(
        {
          _id: id,
          status,
          role,
          ...(permissions.length ? { permissions } : { $or: [{ permissions: [] }, { permissions: null }] }),
          isAvailableForSupport: isAvailableForSupport ? { $ne: true } : true,
        },
        { $set: { isAvailableForSupport } },
        { returnDocument: 'after' },
      )
      .exec();
    return updated ? AdminPersistenceMapper.toDomain(updated) : null;
  }

  async findActiveAdmins(): Promise<AdminAggregate[]> {
    const documents = await this._model.find({ status: AdminStatus.ACTIVE }).exec();
    return AdminPersistenceMapper.toDomainList(documents);
  }

  async findByIds(ids: string[]): Promise<AdminAggregate[]> {
    const uniqueIds = Array.from(new Set(ids.filter((id) => Types.ObjectId.isValid(id))));
    if (uniqueIds.length === 0) {
      return [];
    }

    const documents = await this._model.find({ _id: { $in: uniqueIds } }).exec();
    return AdminPersistenceMapper.toDomainList(documents);
  }

  async delete(id: string): Promise<void> {
    await this._model.findByIdAndDelete(id).exec();
  }
}
