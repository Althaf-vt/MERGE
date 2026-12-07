import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../domain/constants/system-settings-error-messages.constant';
import { SYSTEM_SETTINGS_KEY } from '../../domain/constants/system-settings.constants';
import { SystemSettingsAggregate } from '../../domain/entities/system-settings.entity';
import {
  ISystemSettingsRepository,
  SystemSettingsSectionUpdatePayload,
} from '../../domain/interfaces/system-settings-repository.interface';
import { MONGO_DUPLICATE_KEY_ERROR_CODE } from '../constants/system-settings-persistence.constant';
import { SystemSettingsPersistenceMapper } from './mappers/system-settings-persistence.mapper';
import {
  SystemSettingsDocument,
  SystemSettingsSchemaClass,
} from './system-settings.schema';

@Injectable()
export class MongoSystemSettingsRepository implements ISystemSettingsRepository {
  constructor(
    @InjectModel(SystemSettingsSchemaClass.name)
    private readonly _model: Model<SystemSettingsDocument>,
  ) {}

  async findOrCreateDefault(): Promise<SystemSettingsAggregate> {
    const existing = await this._model
      .findOne({ settingsKey: SYSTEM_SETTINGS_KEY })
      .exec();
    if (existing) {
      return SystemSettingsPersistenceMapper.toDomain(existing);
    }

    const defaultAggregate = SystemSettingsAggregate.createDefault();
    const insertData =
      SystemSettingsPersistenceMapper.toPersistence(defaultAggregate);

    try {
      const created = await this._model
        .findOneAndUpdate(
          { settingsKey: SYSTEM_SETTINGS_KEY },
          { $setOnInsert: insertData },
          { upsert: true, returnDocument: 'after' },
        )
        .exec();

      if (!created) {
        throw new DomainException(
          ErrorCode.INTERNAL_SERVER_ERROR,
          SYSTEM_SETTINGS_ERROR_MESSAGES.SETTINGS_NOT_FOUND,
        );
      }

      return SystemSettingsPersistenceMapper.toDomain(created);
    } catch (error: unknown) {
      const mongoError = error as { code?: number };
      if (mongoError.code === MONGO_DUPLICATE_KEY_ERROR_CODE) {
        const doc = await this._model
          .findOne({ settingsKey: SYSTEM_SETTINGS_KEY })
          .exec();
        if (doc) {
          return SystemSettingsPersistenceMapper.toDomain(doc);
        }
      }
      throw error;
    }
  }

  async updateSectionWithVersionCheck(
    expectedVersion: number,
    payload: SystemSettingsSectionUpdatePayload,
    updatedByAdminId: string,
  ): Promise<SystemSettingsAggregate> {
    const fieldName = SystemSettingsPersistenceMapper.getSectionField(
      payload.section,
    );

    const updated = await this._model
      .findOneAndUpdate(
        {
          settingsKey: SYSTEM_SETTINGS_KEY,
          version: expectedVersion,
        },
        {
          $set: {
            [fieldName]: payload.data,
            lastUpdatedByAdminId: updatedByAdminId,
            lastUpdatedSection: payload.section,
          },
          $inc: { version: 1 },
        },
        { returnDocument: 'after' },
      )
      .exec();

    if (!updated) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        SYSTEM_SETTINGS_ERROR_MESSAGES.VERSION_CONFLICT,
      );
    }

    return SystemSettingsPersistenceMapper.toDomain(updated);
  }
}
