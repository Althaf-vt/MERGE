import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../domain/constants/system-settings-error-messages.constant';
import { DEFAULT_SYSTEM_SETTINGS, SYSTEM_SETTINGS_KEY } from '../../domain/constants/system-settings.constants';
import { SystemSettingsAggregate } from '../../domain/entities/system-settings.entity';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import {
  ISystemSettingsRepository,
  SystemSettingsSectionUpdatePayload,
} from '../../domain/interfaces/system-settings-repository.interface';
import { MONGO_DUPLICATE_KEY_ERROR_CODE } from '../constants/system-settings-persistence.constant';
import { SystemSettingsPersistenceMapper } from './mappers/system-settings-persistence.mapper';
import {
  SystemSettingsDocument,
  SystemSettingsPersistenceRecord,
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
      .lean<SystemSettingsPersistenceRecord>()
      .exec();
    if (existing) {
      return SystemSettingsPersistenceMapper.toDomain(existing);
    }

    const defaultAggregate = SystemSettingsAggregate.createDefault();
    const insertData = SystemSettingsPersistenceMapper.toPersistence(defaultAggregate);

    try {
      const created = await this._model
        .findOneAndUpdate(
          { settingsKey: SYSTEM_SETTINGS_KEY },
          { $setOnInsert: insertData },
          { upsert: true, returnDocument: 'after' },
        )
        .lean<SystemSettingsPersistenceRecord>()
        .exec();

      if (!created) {
        throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, SYSTEM_SETTINGS_ERROR_MESSAGES.SETTINGS_NOT_FOUND);
      }

      return SystemSettingsPersistenceMapper.toDomain(created);
    } catch (error: unknown) {
      const mongoError = error as { code?: number };
      if (mongoError.code === MONGO_DUPLICATE_KEY_ERROR_CODE) {
        const doc = await this._model
          .findOne({ settingsKey: SYSTEM_SETTINGS_KEY })
          .lean<SystemSettingsPersistenceRecord>()
          .exec();
        if (doc) {
          return SystemSettingsPersistenceMapper.toDomain(doc);
        }
      }
      throw error;
    }
  }

  async updateSectionWithRevisionCheck(
    expectedRevision: number,
    nextVersion: string,
    payload: SystemSettingsSectionUpdatePayload,
    updatedByAdminId: string,
  ): Promise<SystemSettingsAggregate> {
    const fieldName = SystemSettingsPersistenceMapper.getSectionField(payload.section);
    const existingForMigration =
      payload.section !== SettingsSection.NOTIFICATIONS
        ? await this._model.findOne({ settingsKey: SYSTEM_SETTINGS_KEY }).lean<SystemSettingsPersistenceRecord>().exec()
        : null;

    const migrated = await this._updateMigratedRow(
      expectedRevision,
      nextVersion,
      fieldName,
      payload,
      updatedByAdminId,
      existingForMigration ?? undefined,
    );
    if (migrated) {
      return SystemSettingsPersistenceMapper.toDomain(migrated);
    }

    const unmigrated = await this._model
      .findOne({ settingsKey: SYSTEM_SETTINGS_KEY, revision: { $exists: false } })
      .lean<SystemSettingsPersistenceRecord>()
      .exec();

    if (unmigrated) {
      const derivedRevision = SystemSettingsPersistenceMapper.deriveLegacyRevision(unmigrated.version);
      if (derivedRevision !== expectedRevision) {
        throw new DomainException(ErrorCode.CONFLICT, SYSTEM_SETTINGS_ERROR_MESSAGES.VERSION_CONFLICT);
      }

      const legacyUpdated = await this._model.collection.findOneAndUpdate(
        {
          settingsKey: SYSTEM_SETTINGS_KEY,
          revision: { $exists: false },
          version: unmigrated.version,
        },
        {
          $set: {
            ...this._buildUpdateFields(fieldName, nextVersion, payload, updatedByAdminId, unmigrated),
            revision: expectedRevision + 1,
            updatedAt: new Date(),
          },
        },
        { returnDocument: 'after' },
      );

      if (legacyUpdated) {
        return SystemSettingsPersistenceMapper.toDomain(legacyUpdated as unknown as SystemSettingsPersistenceRecord);
      }

      const retried = await this._updateMigratedRow(
        expectedRevision,
        nextVersion,
        fieldName,
        payload,
        updatedByAdminId,
        existingForMigration ?? undefined,
      );
      if (retried) {
        return SystemSettingsPersistenceMapper.toDomain(retried);
      }
    }

    throw new DomainException(ErrorCode.CONFLICT, SYSTEM_SETTINGS_ERROR_MESSAGES.VERSION_CONFLICT);
  }

  private async _updateMigratedRow(
    expectedRevision: number,
    nextVersion: string,
    fieldName: string,
    payload: SystemSettingsSectionUpdatePayload,
    updatedByAdminId: string,
    existingRecord?: SystemSettingsPersistenceRecord,
  ): Promise<SystemSettingsPersistenceRecord | null> {
    return this._model
      .findOneAndUpdate(
        {
          settingsKey: SYSTEM_SETTINGS_KEY,
          revision: expectedRevision,
        },
        {
          $set: this._buildUpdateFields(fieldName, nextVersion, payload, updatedByAdminId, existingRecord),
          $inc: { revision: 1 },
        },
        { returnDocument: 'after' },
      )
      .lean<SystemSettingsPersistenceRecord>()
      .exec();
  }

  private _buildUpdateFields(
    fieldName: string,
    nextVersion: string,
    payload: SystemSettingsSectionUpdatePayload,
    updatedByAdminId: string,
    existingRecord?: SystemSettingsPersistenceRecord,
  ): Record<string, unknown> {
    const fields: Record<string, unknown> = {
      [fieldName]: payload.data,
      version: nextVersion,
      lastUpdatedByAdminId: updatedByAdminId,
      lastUpdatedSection: payload.section,
    };

    if (payload.section !== SettingsSection.NOTIFICATIONS && existingRecord) {
      const normalized = SystemSettingsPersistenceMapper.normalizeNotificationTemplates(
        existingRecord.notifications?.templates,
        existingRecord.updatedAt ?? existingRecord.createdAt,
      );
      if (normalized.needsMigration) {
        fields.notifications = {
          ...DEFAULT_SYSTEM_SETTINGS.notifications,
          ...(existingRecord.notifications ?? {}),
          templates: normalized.templates,
        };
      }
    }

    return fields;
  }
}
